import { db } from '@/db';
import { users } from '@/db/schema';
import { ratelimit } from '@/lib/ratelimit';
import { getClerkUserName } from '@/lib/utils';
import { auth, currentUser } from '@clerk/nextjs/server';
import { initTRPC, TRPCError } from '@trpc/server';
import { eq } from 'drizzle-orm';
import { cache } from 'react';
import superjson from "superjson";

export const createTRPCContext = cache(async () => {
  const { userId } = await auth();

  return {clerkUserId: userId};
});

export type Context = Awaited<ReturnType<typeof createTRPCContext >>;
// Avoid exporting the entire t-object
// since it's not very descriptive.
// For instance, the use of a t variable
// is common in i18n libraries.
const t = initTRPC.context<Context>().create({
  /**
   * @see https://trpc.io/docs/server/data-transformers
   */
  transformer: superjson,
});

const findUser = async (clerkUserId: string) => {
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.clerkId, clerkUserId))
    .limit(1);

  return user;
};

// Users normally arrive through the Clerk webhook. If that was missed (webhook
// down, fresh database), create the row on first use instead of locking them out.
const findOrCreateUser = async (clerkUserId: string) => {
  const existing = await findUser(clerkUserId);
  if (existing) return existing;

  const clerkUser = await currentUser();
  if (!clerkUser) return undefined;

  await db
    .insert(users)
    .values({
      clerkId: clerkUser.id,
      name: getClerkUserName(clerkUser.firstName, clerkUser.lastName),
      imageUrl: clerkUser.imageUrl,
    })
    .onConflictDoNothing();

  return findUser(clerkUserId);
};

// Base router and procedure helpers
export const createTRPCRouter = t.router;
export const createCallerFactory = t.createCallerFactory;
export const baseProcedure = t.procedure;

// Public, but knows who is asking: viewerId is null when signed out.
export const viewerProcedure = t.procedure.use(async function withViewer({ ctx, next }) {
  const viewer = ctx.clerkUserId ? await findUser(ctx.clerkUserId) : undefined;

  return next({ ctx: { ...ctx, viewerId: viewer?.id ?? null } });
});

export const protectedProcedure = t.procedure.use(async function isAuthed(opts) {
  const {ctx} = opts;

  if (!ctx.clerkUserId){
    throw new TRPCError({code:"UNAUTHORIZED"});
  }

  const user = await findOrCreateUser(ctx.clerkUserId);

  if (!user){
    throw new TRPCError({code:"UNAUTHORIZED"});
  }

  const {success} = await ratelimit.limit(user.id)

  if (!success){
    throw new TRPCError({code:"TOO_MANY_REQUESTS"});
  }

  return opts.next({
    ctx: {
      ...ctx,
      user,
    },
  });
});
