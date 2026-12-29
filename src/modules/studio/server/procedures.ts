import {z} from "zod";
import { db } from "@/db";
import { comments, users, videos } from "@/db/schema";
import { TRPCError } from "@trpc/server";
import { eq, and } from "drizzle-orm";
import { afterCursor, dateCursorSchema, limitSchema, newestFirst, toPage } from "@/lib/pagination";
import { videoListColumns } from "@/modules/videos/server/queries";
import { createTRPCRouter, protectedProcedure } from "@/trpc/init";

export const studioRouter = createTRPCRouter({
    getOne: protectedProcedure
        .input(z.object({id: z.string().uuid()}))
        .query(async({ ctx, input}) => {
            const {id: userId} = ctx.user;
            const {id} = input;

            const [video] = await db
            .select()
            .from(videos)
            .where(and(
                eq(videos.id, id),
                eq(videos.userId, userId)
            ));


            if (!video) {
                throw new TRPCError({ code: "NOT_FOUND"});  
            }

            return video;
        }),

    getMany: protectedProcedure
    .input(z.object({ cursor: dateCursorSchema, limit: limitSchema }))
    .query(async ({ ctx, input: { cursor, limit } }) => {
        const rows = await db
        .select({
            ...videoListColumns(),
            commentCount: db.$count(comments, eq(comments.videoId, videos.id)),
        })
        .from(videos)
        .innerJoin(users, eq(videos.userId, users.id))
        .where(and(
            eq(videos.userId, ctx.user.id),
            afterCursor(videos.updatedAt, videos.id, cursor),
        ))
        .orderBy(...newestFirst(videos.updatedAt, videos.id))
        .limit(limit + 1);

        return toPage(rows, limit, (last) => ({ id: last.id, date: last.updatedAt }));
    }),
});
