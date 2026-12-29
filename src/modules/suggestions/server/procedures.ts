import { TRPCError } from "@trpc/server";
import { and, eq, ne } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db";
import { users, videos } from "@/db/schema";
import { afterCursor, dateCursorSchema, limitSchema, newestFirst, toPage } from "@/lib/pagination";
import { videoListColumns, videoVisibleTo } from "@/modules/videos/server/queries";
import { createTRPCRouter, viewerProcedure } from "@/trpc/init";

export const suggestionsRouter = createTRPCRouter({
  getMany: viewerProcedure
    .input(
      z.object({
        videoId: z.string().uuid(),
        cursor: dateCursorSchema,
        limit: limitSchema,
      })
    )
    .query(async ({ ctx, input: { videoId, cursor, limit } }) => {
      const [current] = await db
        .select({ categoryId: videos.categoryId })
        .from(videos)
        .where(and(eq(videos.id, videoId), videoVisibleTo(ctx.viewerId)));

      if (!current) throw new TRPCError({ code: "NOT_FOUND" });

      const rows = await db
        .select(videoListColumns())
        .from(videos)
        .innerJoin(users, eq(videos.userId, users.id))
        .where(
          and(
            ne(videos.id, videoId),
            eq(videos.visibility, "public"),
            current.categoryId
              ? eq(videos.categoryId, current.categoryId)
              : undefined,
            afterCursor(videos.updatedAt, videos.id, cursor)
          )
        )
        .orderBy(...newestFirst(videos.updatedAt, videos.id))
        .limit(limit + 1);

      return toPage(rows, limit, (last) => ({ id: last.id, date: last.updatedAt }));
    }),
});
