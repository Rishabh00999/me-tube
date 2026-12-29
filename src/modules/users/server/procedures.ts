import { TRPCError } from "@trpc/server";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db";
import { subscriptions, users, videos } from "@/db/schema";
import { publicUserColumns } from "@/modules/videos/server/queries";
import { createTRPCRouter, protectedProcedure, viewerProcedure } from "@/trpc/init";

export const usersRouter = createTRPCRouter({
  getCurrent: protectedProcedure.query(({ ctx }) => ({ id: ctx.user.id })),

  getOne: viewerProcedure
    .input(z.object({ id: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const [[user], videoCount, subscriberCount, viewerSubscriptions] =
        await Promise.all([
          db
            .select({ ...publicUserColumns, bannerUrl: users.bannerUrl })
            .from(users)
            .where(eq(users.id, input.id)),
          db.$count(
            videos,
            and(eq(videos.userId, input.id), eq(videos.visibility, "public"))
          ),
          db.$count(subscriptions, eq(subscriptions.creatorId, input.id)),
          db.$count(
            subscriptions,
            and(
              eq(subscriptions.creatorId, input.id),
              ctx.viewerId
                ? eq(subscriptions.viewerId, ctx.viewerId)
                : sql`false`
            )
          ),
        ]);

      if (!user) throw new TRPCError({ code: "NOT_FOUND" });

      return {
        ...user,
        videoCount,
        subscriberCount,
        viewerSubscribed: viewerSubscriptions > 0,
      };
    }),
});
