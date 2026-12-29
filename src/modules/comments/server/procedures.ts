import { TRPCError } from "@trpc/server";
import { and, eq, getTableColumns, isNull, sql } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db";
import { commentReactions, comments, users } from "@/db/schema";
import { afterCursor, dateCursorSchema, limitSchema, newestFirst, toPage } from "@/lib/pagination";
import { assertVideoVisible, publicUserColumns } from "@/modules/videos/server/queries";
import { createTRPCRouter, protectedProcedure, viewerProcedure } from "@/trpc/init";

import { commentValueSchema } from "../schema";

const reactionCount = (type: "like" | "dislike") =>
  sql<number>`(select count(*) from ${commentReactions} as "r" where "r"."comment_id" = ${comments.id} and "r"."type" = ${type})`.mapWith(Number);

export const commentsRouter = createTRPCRouter({
  getMany: viewerProcedure
    .input(
      z.object({
        videoId: z.string().uuid(),
        parentId: z.string().uuid().nullish(),
        cursor: dateCursorSchema,
        limit: limitSchema,
      })
    )
    .query(async ({ ctx, input: { videoId, parentId, cursor, limit } }) => {
      await assertVideoVisible(videoId, ctx.viewerId);

      const [totalCount, rows] = await Promise.all([
        db.$count(comments, eq(comments.videoId, videoId)),
        db
          .select({
            ...getTableColumns(comments),
            user: publicUserColumns,
            viewerReaction: commentReactions.type,
            replyCount: sql<number>`(select count(*) from ${comments} as "c" where "c"."parent_id" = ${comments.id})`.mapWith(Number),
            likeCount: reactionCount("like"),
            dislikeCount: reactionCount("dislike"),
          })
          .from(comments)
          .innerJoin(users, eq(comments.userId, users.id))
          .leftJoin(
            commentReactions,
            and(
              eq(commentReactions.commentId, comments.id),
              ctx.viewerId
                ? eq(commentReactions.userId, ctx.viewerId)
                : sql`false`
            )
          )
          .where(
            and(
              eq(comments.videoId, videoId),
              parentId ? eq(comments.parentId, parentId) : isNull(comments.parentId),
              afterCursor(comments.createdAt, comments.id, cursor)
            )
          )
          .orderBy(...newestFirst(comments.createdAt, comments.id))
          .limit(limit + 1),
      ]);

      return {
        totalCount,
        ...toPage(rows, limit, (last) => ({ id: last.id, date: last.createdAt })),
      };
    }),

  create: protectedProcedure
    .input(
      z.object({
        videoId: z.string().uuid(),
        parentId: z.string().uuid().nullish(),
        value: commentValueSchema,
      })
    )
    .mutation(async ({ ctx, input: { videoId, parentId, value } }) => {
      await assertVideoVisible(videoId, ctx.user.id);

      if (parentId) {
        // Replies are one level deep and must stay on the same video.
        const [parent] = await db
          .select({ id: comments.id })
          .from(comments)
          .where(
            and(
              eq(comments.id, parentId),
              eq(comments.videoId, videoId),
              isNull(comments.parentId)
            )
          );

        if (!parent) throw new TRPCError({ code: "BAD_REQUEST" });
      }

      const [comment] = await db
        .insert(comments)
        .values({ userId: ctx.user.id, videoId, parentId, value })
        .returning();

      return comment;
    }),

  remove: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const [removed] = await db
        .delete(comments)
        .where(and(eq(comments.id, input.id), eq(comments.userId, ctx.user.id)))
        .returning();

      if (!removed) throw new TRPCError({ code: "NOT_FOUND" });

      return removed;
    }),
});
