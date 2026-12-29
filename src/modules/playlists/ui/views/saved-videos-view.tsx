"use client";

import { PageHeader } from "@/components/page-header";
import { QueryBoundary } from "@/components/query-boundary";
import { DEFAULT_LIMIT } from "@/constants";
import { VideoGrid, VideoGridSkeleton } from "@/modules/videos/ui/components/video-grid";
import { trpc } from "@/trpc/client";

const className = "max-w-[2400px] mx-auto mb-10 px-4 pt-2.5 flex flex-col gap-y-6";

export const HistoryView = () => (
  <div className={className}>
    <PageHeader title="History" description="Videos you have watched" />
    <QueryBoundary fallback={<VideoGridSkeleton />}>
      <HistoryVideos />
    </QueryBoundary>
  </div>
);

const HistoryVideos = () => {
  const [data, query] = trpc.playlists.getHistory.useSuspenseInfiniteQuery(
    { limit: DEFAULT_LIMIT },
    { getNextPageParam: (lastPage) => lastPage.nextCursor }
  );

  return (
    <VideoGrid
      videos={data.pages.flatMap((page) => page.items)}
      query={query}
      emptyMessage="Videos you watch will show up here"
    />
  );
};

export const LikedView = () => (
  <div className={className}>
    <PageHeader title="Liked videos" description="Videos you have liked" />
    <QueryBoundary fallback={<VideoGridSkeleton />}>
      <LikedVideos />
    </QueryBoundary>
  </div>
);

const LikedVideos = () => {
  const [data, query] = trpc.playlists.getLiked.useSuspenseInfiniteQuery(
    { limit: DEFAULT_LIMIT },
    { getNextPageParam: (lastPage) => lastPage.nextCursor }
  );

  return (
    <VideoGrid
      videos={data.pages.flatMap((page) => page.items)}
      query={query}
      emptyMessage="Videos you like will show up here"
    />
  );
};
