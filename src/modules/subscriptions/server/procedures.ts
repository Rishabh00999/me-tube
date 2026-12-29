import { TRPCError } from "@trpc/server";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db";
import { subscriptions, users } from "@/db/schema";
import { afterCursor, dateCursorSchema, limitSchema, newestFirst, toPage } from "@/lib/pagination";
import { publicUserColumns } from "@/modules/videos/server/queries";
import { createTRPCRouter, protectedProcedure } from "@/trpc/init";

const creatorInput = z.object({ userId: z.string().uuid() });

export const subscriptionsRouter = createTRPCRouter({
  getMany: protectedProcedure
    .input(z.object({ cursor: dateCursorSchema, limit: limitSchema }))
    .query(async ({ ctx, input: { cursor, limit } }) => {
      const rows = await db
        .select({
          subscribedAt: subscriptions.createdAt,
          user: {
            ...publicUserColumns,
            subscriberCount: sql<number>`(select count(*) from ${subscriptions} as "s" where "s"."creator_id" = ${users.id})`.mapWith(Number),
          },
        })
        .from(subscriptions)
        .innerJoin(users, eq(subscriptions.creatorId, users.id))
        .where(
          and(
            eq(subscriptions.viewerId, ctx.user.id),
            afterCursor(subscriptions.createdAt, subscriptions.creatorId, cursor)
          )
        )
        .orderBy(...newestFirst(subscriptions.createdAt, subscriptions.creatorId))
        .limit(limit + 1);

      return toPage(rows, limit, (last) => ({ id: last.user.id, date: last.subscribedAt }));
    }),

  create: protectedProcedure
    .input(creatorInput)
    .mutation(async ({ ctx, input }) => {
      if (input.userId === ctx.user.id) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "You cannot subscribe to yourself" });
      }

      const [creator] = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.id, input.userId));

      if (!creator) throw new TRPCError({ code: "NOT_FOUND" });

      await db
        .insert(subscriptions)
        .values({ viewerId: ctx.user.id, creatorId: input.userId })
        .onConflictDoNothing();
    }),

  remove: protectedProcedure
    .input(creatorInput)
    .mutation(async ({ ctx, input }) => {
      await db
        .delete(subscriptions)
        .where(
          and(
            eq(subscriptions.viewerId, ctx.user.id),
            eq(subscriptions.creatorId, input.userId)
          )
        );
    }),
});
