import { and, eq, ilike, or } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db";
import { users, videos } from "@/db/schema";
import { afterCursor, dateCursorSchema, limitSchema, newestFirst, toPage } from "@/lib/pagination";
import { videoListColumns } from "@/modules/videos/server/queries";
import { baseProcedure, createTRPCRouter } from "@/trpc/init";

export const searchRouter = createTRPCRouter({
  getMany: baseProcedure
    .input(
      z.object({
        query: z.string().trim().max(200).nullish(),
        categoryId: z.string().uuid().nullish(),
        cursor: dateCursorSchema,
        limit: limitSchema,
      })
    )
    .query(async ({ input: { query, categoryId, cursor, limit } }) => {
      // Escape LIKE wildcards so "100%" searches for a literal percent sign.
      const pattern = query && `%${query.replace(/[\\%_]/g, "\\$&")}%`;

      const rows = await db
        .select(videoListColumns())
        .from(videos)
        .innerJoin(users, eq(videos.userId, users.id))
        .where(
          and(
            eq(videos.visibility, "public"),
            pattern
              ? or(
                  ilike(videos.title, pattern),
                  ilike(videos.description, pattern),
                  ilike(users.name, pattern)
                )
              : undefined,
            categoryId ? eq(videos.categoryId, categoryId) : undefined,
            afterCursor(videos.updatedAt, videos.id, cursor)
          )
        )
        .orderBy(...newestFirst(videos.updatedAt, videos.id))
        .limit(limit + 1);

      return toPage(rows, limit, (last) => ({ id: last.id, date: last.updatedAt }));
    }),
});
