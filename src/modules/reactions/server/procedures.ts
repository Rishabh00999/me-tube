import { TRPCError } from "@trpc/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db";
import { commentReactions, comments, reactionType, videoReactions } from "@/db/schema";
import { assertVideoVisible } from "@/modules/videos/server/queries";
import { createTRPCRouter, protectedProcedure } from "@/trpc/init";

const typeSchema = z.enum(reactionType.enumValues);

// Each mutation toggles: repeating a reaction clears it, the other one replaces it.
export const reactionsRouter = createTRPCRouter({
  toggleVideo: protectedProcedure
    .input(z.object({ videoId: z.string().uuid(), type: typeSchema }))
    .mutation(async ({ ctx, input: { videoId, type } }) => {
      const userId = ctx.user.id;
      await assertVideoVisible(videoId, userId);

      const removed = await db
        .delete(videoReactions)
        .where(
          and(
            eq(videoReactions.userId, userId),
            eq(videoReactions.videoId, videoId),
            eq(videoReactions.type, type)
          )
        )
        .returning();

      if (removed.length) return { type: null };

      await db
        .insert(videoReactions)
        .values({ userId, videoId, type })
        .onConflictDoUpdate({
          target: [videoReactions.userId, videoReactions.videoId],
          set: { type, updatedAt: new Date() },
        });

      return { type };
    }),

  toggleComment: protectedProcedure
    .input(z.object({ commentId: z.string().uuid(), type: typeSchema }))
    .mutation(async ({ ctx, input: { commentId, type } }) => {
      const userId = ctx.user.id;

      const [comment] = await db
        .select({ videoId: comments.videoId })
        .from(comments)
        .where(eq(comments.id, commentId));

      if (!comment) throw new TRPCError({ code: "NOT_FOUND" });
      await assertVideoVisible(comment.videoId, userId);

      const removed = await db
        .delete(commentReactions)
        .where(
          and(
            eq(commentReactions.userId, userId),
            eq(commentReactions.commentId, commentId),
            eq(commentReactions.type, type)
          )
        )
        .returning();

      if (removed.length) return { type: null };

      await db
        .insert(commentReactions)
        .values({ userId, commentId, type })
        .onConflictDoUpdate({
          target: [commentReactions.userId, commentReactions.commentId],
          set: { type, updatedAt: new Date() },
        });

      return { type };
    }),
});
