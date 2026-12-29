import { db } from "@/db";
import { mux } from "@/lib/mux";
import { and, desc, eq, inArray, lt, or, sql } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { subscriptions, users, videoReactions, videos, videoUpdateSchema } from "@/db/schema";
import { baseProcedure, createTRPCRouter, protectedProcedure, viewerProcedure } from "@/trpc/init";
import { z } from "zod";
import { UTApi } from "uploadthing/server";
import { APP_URL } from "@/lib/app-url";
import { workflow } from "@/lib/workflow";
import { afterCursor, dateCursorSchema, limitSchema, newestFirst, toPage } from "@/lib/pagination";
import { videoListColumns, videoViewCount, videoVisibleTo } from "./queries";

const workflowUrl = (name: "title" | "description" | "thumbnail") =>
  `${process.env.UPSTASH_WORKFLOW_URL || APP_URL}/api/videos/workflows/${name}`;

const getOwnVideo = async (id: string, userId: string) => {
  const [video] = await db
    .select()
    .from(videos)
    .where(and(eq(videos.id, id), eq(videos.userId, userId)));

  if (!video) {
    throw new TRPCError({ code: "NOT_FOUND" });
  }

  return video;
};

const ignoreMissing = (error: unknown) => {
  if ((error as { status?: number }).status !== 404) throw error;
};

export const videosRouter = createTRPCRouter({
  getMany: baseProcedure
    .input(
      z.object({
        categoryId: z.string().uuid().nullish(),
        userId: z.string().uuid().nullish(),
        cursor: dateCursorSchema,
        limit: limitSchema,
      })
    )
    .query(async ({ input: { categoryId, userId, cursor, limit } }) => {
      const rows = await db
        .select(videoListColumns())
        .from(videos)
        .innerJoin(users, eq(videos.userId, users.id))
        .where(
          and(
            eq(videos.visibility, "public"),
            categoryId ? eq(videos.categoryId, categoryId) : undefined,
            userId ? eq(videos.userId, userId) : undefined,
            afterCursor(videos.updatedAt, videos.id, cursor)
          )
        )
        .orderBy(...newestFirst(videos.updatedAt, videos.id))
        .limit(limit + 1);

      return toPage(rows, limit, (last) => ({ id: last.id, date: last.updatedAt }));
    }),

  getManyTrending: baseProcedure
    .input(
      z.object({
        cursor: z
          .object({ id: z.string().uuid(), viewCount: z.number() })
          .nullish(),
        limit: limitSchema,
      })
    )
    .query(async ({ input: { cursor, limit } }) => {
      const viewCount = videoViewCount();

      const rows = await db
        .select(videoListColumns())
        .from(videos)
        .innerJoin(users, eq(videos.userId, users.id))
        .where(
          and(
            eq(videos.visibility, "public"),
            cursor
              ? or(
                  lt(viewCount, cursor.viewCount),
                  and(eq(viewCount, cursor.viewCount), lt(videos.id, cursor.id))
                )
              : undefined
          )
        )
        .orderBy(desc(viewCount), desc(videos.id))
        .limit(limit + 1);

      return toPage(rows, limit, (last) => ({ id: last.id, viewCount: last.viewCount }));
    }),

  getManySubscribed: protectedProcedure
    .input(z.object({ cursor: dateCursorSchema, limit: limitSchema }))
    .query(async ({ ctx, input: { cursor, limit } }) => {
      const creators = db
        .select({ id: subscriptions.creatorId })
        .from(subscriptions)
        .where(eq(subscriptions.viewerId, ctx.user.id));

      const rows = await db
        .select(videoListColumns())
        .from(videos)
        .innerJoin(users, eq(videos.userId, users.id))
        .where(
          and(
            eq(videos.visibility, "public"),
            inArray(videos.userId, creators),
            afterCursor(videos.updatedAt, videos.id, cursor)
          )
        )
        .orderBy(...newestFirst(videos.updatedAt, videos.id))
        .limit(limit + 1);

      return toPage(rows, limit, (last) => ({ id: last.id, date: last.updatedAt }));
    }),

  getOne: viewerProcedure
    .input(z.object({ id: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const [video] = await db
        .select(videoListColumns())
        .from(videos)
        .innerJoin(users, eq(videos.userId, users.id))
        .where(and(eq(videos.id, input.id), videoVisibleTo(ctx.viewerId)));

      if (!video) {
        throw new TRPCError({ code: "NOT_FOUND" });
      }

      const creatorId = video.userId;
      const viewerId = ctx.viewerId;

      const [subscriberCount, viewerSubscriptions, [viewerReaction]] =
        await Promise.all([
          db.$count(subscriptions, eq(subscriptions.creatorId, creatorId)),
          db.$count(
            subscriptions,
            and(
              eq(subscriptions.creatorId, creatorId),
              viewerId ? eq(subscriptions.viewerId, viewerId) : sql`false`
            )
          ),
          db
            .select({ type: videoReactions.type })
            .from(videoReactions)
            .where(
              and(
                eq(videoReactions.videoId, video.id),
                viewerId ? eq(videoReactions.userId, viewerId) : sql`false`
              )
            ),
        ]);

      return {
        ...video,
        user: {
          ...video.user,
          subscriberCount,
          viewerSubscribed: viewerSubscriptions > 0,
        },
        viewerReaction: viewerReaction?.type ?? null,
      };
    }),

  // Pulls the current state from Mux, for when a webhook was missed.
  revalidate: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const video = await getOwnVideo(input.id, ctx.user.id);

      if (!video.muxUploadId) {
        throw new TRPCError({ code: "BAD_REQUEST" });
      }

      const assetId =
        video.muxAssetId ??
        (await mux.video.uploads.retrieve(video.muxUploadId)).asset_id;

      if (!assetId) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Mux has not received this upload yet",
        });
      }

      const asset = await mux.video.assets.retrieve(assetId);
      const track = asset.tracks?.find((item) => item.type === "text");

      const [updatedVideo] = await db
        .update(videos)
        .set({
          muxAssetId: asset.id,
          muxStatus: asset.status,
          muxPlaybackId: asset.playback_ids?.[0]?.id,
          muxTrackId: track?.id,
          muxTrackStatus: track?.status,
          duration: asset.duration ? Math.round(asset.duration * 1000) : undefined,
        })
        .where(eq(videos.id, video.id))
        .returning();

      return updatedVideo;
    }),

  generateDescription: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const { id: userId } = ctx.user;
      await getOwnVideo(input.id, userId);

      const { workflowRunId } = await workflow.trigger({
        url: workflowUrl("description"),
        body: { userId, videoId: input.id},
      });
      return workflowRunId;
    }),

  generateTitle: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const { id: userId } = ctx.user;
      await getOwnVideo(input.id, userId);

      const { workflowRunId } = await workflow.trigger({
        url: workflowUrl("title"),
        body: { userId, videoId: input.id},
      });
      return workflowRunId;
    }),

  generateThumbnail: protectedProcedure
    .input(z.object({ id: z.string().uuid(), prompt: z.string().min(10) }))
    .mutation(async ({ ctx, input }) => {
      const { id: userId } = ctx.user;
      await getOwnVideo(input.id, userId);

      const { workflowRunId } = await workflow.trigger({
        url: workflowUrl("thumbnail"),
        body: { userId, videoId: input.id, prompt: input.prompt},
      });
      
      return workflowRunId;
    }),

  restoreThumbnail: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const video = await getOwnVideo(input.id, ctx.user.id);

      if (!video.muxPlaybackId) {
        throw new TRPCError({ code: "BAD_REQUEST" });
      }

      const utapi = new UTApi();
      const { data } = await utapi.uploadFilesFromUrl(
        `https://image.mux.com/${video.muxPlaybackId}/thumbnail.jpg`
      );

      if (!data) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      }

      const [updatedVideo] = await db
        .update(videos)
        .set({ thumbnailUrl: data.ufsUrl, thumbnailKey: data.key })
        .where(eq(videos.id, video.id))
        .returning();

      // Delete the old file last, so a failure never leaves the video without one.
      if (video.thumbnailKey) {
        await utapi.deleteFiles(video.thumbnailKey);
      }

      return updatedVideo;
    }),

  remove: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const video = await getOwnVideo(input.id, ctx.user.id);

      // Stored files go first: once the row is gone nothing points to them.
      if (video.muxAssetId) {
        await mux.video.assets.delete(video.muxAssetId).catch(ignoreMissing);
      }

      const fileKeys = [video.thumbnailKey, video.previewKey].filter(
        (key) => key !== null
      );
      if (fileKeys.length) {
        await new UTApi().deleteFiles(fileKeys);
      }

      await db.delete(videos).where(eq(videos.id, video.id));

      return video;
    }),

  update: protectedProcedure
    .input(videoUpdateSchema)
    .mutation(async ({ ctx, input }) => {
      const { id: userId } = ctx.user;

      if (!input.id) {
        throw new TRPCError({ code: "BAD_REQUEST" });
      }

      const [updateVideo] = await db
        .update(videos)
        .set({
          title: input.title,
          description: input.description,
          categoryId: input.categoryId,
          visibility: input.visibility,
          updatedAt: new Date(),
        })
        .where(and(eq(videos.id, input.id), eq(videos.userId, userId)))
        .returning();

      if (!updateVideo) {
        throw new TRPCError({ code: "NOT_FOUND" });
      }

      return updateVideo;
    }),
  create: protectedProcedure.mutation(async ({ ctx }) => {
    const { id: userId } = ctx.user;

    const upload = await mux.video.uploads.create({
      new_asset_settings: {
        passthrough: userId,
        playback_policy: ["public"],
        input: [
          {
            generated_subtitles: [
              {
                language_code: "en",
                name: "English",
              },
            ],
          },
        ],
      },
      cors_origin: process.env.NODE_ENV === "production" ? APP_URL : "*",
    });

    const [video] = await db
      .insert(videos)
      .values({
        userId,
        title: "Untitled",
        muxStatus: "waiting",
        muxUploadId: upload.id,
      })
      .returning();

    return {
      video: video,
      url: upload.url,
    };
  }),
});
