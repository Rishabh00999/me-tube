import { TRPCError } from "@trpc/server";
import { and, eq, getTableColumns, sql } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db";
import { playlists, playlistVideos, users, videoReactions, videos, videoViews } from "@/db/schema";
import { afterCursor, dateCursorSchema, limitSchema, newestFirst, toPage } from "@/lib/pagination";
import { assertVideoVisible, videoListColumns, videoVisibleTo } from "@/modules/videos/server/queries";
import { createTRPCRouter, protectedProcedure } from "@/trpc/init";

import { playlistNameSchema } from "../schema";

const pageInput = z.object({ cursor: dateCursorSchema, limit: limitSchema });
const idInput = z.object({ id: z.string().uuid() });
const playlistVideoInput = z.object({
  playlistId: z.string().uuid(),
  videoId: z.string().uuid(),
});

const getOwnPlaylist = async (id: string, userId: string) => {
  const [playlist] = await db
    .select()
    .from(playlists)
    .where(and(eq(playlists.id, id), eq(playlists.userId, userId)));

  if (!playlist) throw new TRPCError({ code: "NOT_FOUND" });

  return playlist;
};

const videoCount = () =>
  db.$count(playlistVideos, eq(playlistVideos.playlistId, playlists.id));

export const playlistsRouter = createTRPCRouter({
  getHistory: protectedProcedure
    .input(pageInput)
    .query(async ({ ctx, input: { cursor, limit } }) => {
      const rows = await db
        .select({ ...videoListColumns(), listedAt: videoViews.updatedAt })
        .from(videoViews)
        .innerJoin(videos, eq(videoViews.videoId, videos.id))
        .innerJoin(users, eq(videos.userId, users.id))
        .where(
          and(
            eq(videoViews.userId, ctx.user.id),
            videoVisibleTo(ctx.user.id),
            afterCursor(videoViews.updatedAt, videoViews.videoId, cursor)
          )
        )
        .orderBy(...newestFirst(videoViews.updatedAt, videoViews.videoId))
        .limit(limit + 1);

      return toPage(rows, limit, (last) => ({ id: last.id, date: last.listedAt }));
    }),

  getLiked: protectedProcedure
    .input(pageInput)
    .query(async ({ ctx, input: { cursor, limit } }) => {
      const rows = await db
        .select({ ...videoListColumns(), listedAt: videoReactions.updatedAt })
        .from(videos)
        .innerJoin(users, eq(videos.userId, users.id))
        .innerJoin(videoReactions, eq(videoReactions.videoId, videos.id))
        .where(
          and(
            eq(videoReactions.userId, ctx.user.id),
            eq(videoReactions.type, "like"),
            videoVisibleTo(ctx.user.id),
            afterCursor(videoReactions.updatedAt, videoReactions.videoId, cursor)
          )
        )
        .orderBy(...newestFirst(videoReactions.updatedAt, videoReactions.videoId))
        .limit(limit + 1);

      return toPage(rows, limit, (last) => ({ id: last.id, date: last.listedAt }));
    }),

  getVideos: protectedProcedure
    .input(pageInput.extend({ playlistId: z.string().uuid() }))
    .query(async ({ ctx, input: { playlistId, cursor, limit } }) => {
      await getOwnPlaylist(playlistId, ctx.user.id);

      const rows = await db
        .select({ ...videoListColumns(), listedAt: playlistVideos.createdAt })
        .from(playlistVideos)
        .innerJoin(videos, eq(playlistVideos.videoId, videos.id))
        .innerJoin(users, eq(videos.userId, users.id))
        .where(
          and(
            eq(playlistVideos.playlistId, playlistId),
            videoVisibleTo(ctx.user.id),
            afterCursor(playlistVideos.createdAt, playlistVideos.videoId, cursor)
          )
        )
        .orderBy(...newestFirst(playlistVideos.createdAt, playlistVideos.videoId))
        .limit(limit + 1);

      return toPage(rows, limit, (last) => ({ id: last.id, date: last.listedAt }));
    }),

  getMany: protectedProcedure
    .input(pageInput)
    .query(async ({ ctx, input: { cursor, limit } }) => {
      const rows = await db
        .select({
          ...getTableColumns(playlists),
          user: { name: users.name },
          videoCount: videoCount(),
          thumbnailUrl: sql<string | null>`(
            select "v"."thumbnail_url" from ${playlistVideos} as "pv"
            join ${videos} as "v" on "v"."id" = "pv"."video_id"
            where "pv"."playlist_id" = ${playlists.id}
              and ("v"."visibility" = 'public' or "v"."user_id" = ${ctx.user.id})
            order by "pv"."created_at" desc limit 1
          )`,
        })
        .from(playlists)
        .innerJoin(users, eq(playlists.userId, users.id))
        .where(
          and(
            eq(playlists.userId, ctx.user.id),
            afterCursor(playlists.updatedAt, playlists.id, cursor)
          )
        )
        .orderBy(...newestFirst(playlists.updatedAt, playlists.id))
        .limit(limit + 1);

      return toPage(rows, limit, (last) => ({ id: last.id, date: last.updatedAt }));
    }),

  getManyForVideo: protectedProcedure
    .input(pageInput.extend({ videoId: z.string().uuid() }))
    .query(async ({ ctx, input: { videoId, cursor, limit } }) => {
      const rows = await db
        .select({
          id: playlists.id,
          name: playlists.name,
          createdAt: playlists.createdAt,
          containsVideo: sql<boolean>`${playlistVideos.videoId} is not null`,
        })
        .from(playlists)
        .leftJoin(
          playlistVideos,
          and(
            eq(playlistVideos.playlistId, playlists.id),
            eq(playlistVideos.videoId, videoId)
          )
        )
        .where(
          and(
            eq(playlists.userId, ctx.user.id),
            // createdAt, not updatedAt: ticking a box must not reorder the list.
            afterCursor(playlists.createdAt, playlists.id, cursor)
          )
        )
        .orderBy(...newestFirst(playlists.createdAt, playlists.id))
        .limit(limit + 1);

      return toPage(rows, limit, (last) => ({ id: last.id, date: last.createdAt }));
    }),

  getOne: protectedProcedure
    .input(idInput)
    .query(({ ctx, input }) => getOwnPlaylist(input.id, ctx.user.id)),

  create: protectedProcedure
    .input(z.object({ name: playlistNameSchema }))
    .mutation(async ({ ctx, input }) => {
      const [playlist] = await db
        .insert(playlists)
        .values({ userId: ctx.user.id, name: input.name })
        .returning();

      return playlist;
    }),

  remove: protectedProcedure
    .input(idInput)
    .mutation(async ({ ctx, input }) => {
      await getOwnPlaylist(input.id, ctx.user.id);
      await db.delete(playlists).where(eq(playlists.id, input.id));
    }),

  addVideo: protectedProcedure
    .input(playlistVideoInput)
    .mutation(async ({ ctx, input }) => {
      await getOwnPlaylist(input.playlistId, ctx.user.id);
      await assertVideoVisible(input.videoId, ctx.user.id);

      await db.insert(playlistVideos).values(input).onConflictDoNothing();
      await db
        .update(playlists)
        .set({ updatedAt: new Date() })
        .where(eq(playlists.id, input.playlistId));
    }),

  removeVideo: protectedProcedure
    .input(playlistVideoInput)
    .mutation(async ({ ctx, input }) => {
      await getOwnPlaylist(input.playlistId, ctx.user.id);

      await db
        .delete(playlistVideos)
        .where(
          and(
            eq(playlistVideos.playlistId, input.playlistId),
            eq(playlistVideos.videoId, input.videoId)
          )
        );
    }),
});
