import { TRPCError } from "@trpc/server";
import { and, eq, getTableColumns, or } from "drizzle-orm";

import { db } from "@/db";
import { users, videoReactions, videos, videoViews } from "@/db/schema";

export const publicUserColumns = {
  id: users.id,
  clerkId: users.clerkId,
  name: users.name,
  imageUrl: users.imageUrl,
};

export const videoViewCount = () =>
  db.$count(videoViews, eq(videoViews.videoId, videos.id));

export const videoReactionCount = (type: "like" | "dislike") =>
  db.$count(
    videoReactions,
    and(eq(videoReactions.videoId, videos.id), eq(videoReactions.type, type))
  );

// Queries using these columns must join users.
export const videoListColumns = () => ({
  ...getTableColumns(videos),
  user: publicUserColumns,
  viewCount: videoViewCount(),
  likeCount: videoReactionCount("like"),
  dislikeCount: videoReactionCount("dislike"),
});

// Private videos are only visible to their owner.
export const videoVisibleTo = (viewerId: string | null) =>
  viewerId
    ? or(eq(videos.visibility, "public"), eq(videos.userId, viewerId))
    : eq(videos.visibility, "public");

export const assertVideoVisible = async (
  videoId: string,
  viewerId: string | null
) => {
  const [video] = await db
    .select({ id: videos.id })
    .from(videos)
    .where(and(eq(videos.id, videoId), videoVisibleTo(viewerId)));

  if (!video) {
    throw new TRPCError({ code: "NOT_FOUND" });
  }
};
