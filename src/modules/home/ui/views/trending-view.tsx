"use client";

import { PageHeader } from "@/components/page-header";
import { QueryBoundary } from "@/components/query-boundary";
import { DEFAULT_LIMIT } from "@/constants";
import { VideoGrid, VideoGridSkeleton } from "@/modules/videos/ui/components/video-grid";
import { trpc } from "@/trpc/client";

export const TrendingView = () => (
  <div className="max-w-[2400px] mx-auto mb-10 px-4 pt-2.5 flex flex-col gap-y-6">
    <PageHeader title="Trending" description="Most viewed videos right now" />
    <QueryBoundary fallback={<VideoGridSkeleton />}>
      <TrendingVideos />
    </QueryBoundary>
  </div>
);

const TrendingVideos = () => {
  const [data, query] = trpc.videos.getManyTrending.useSuspenseInfiniteQuery(
    { limit: DEFAULT_LIMIT },
    { getNextPageParam: (lastPage) => lastPage.nextCursor }
  );

  return (
    <VideoGrid
      videos={data.pages.flatMap((page) => page.items)}
      query={query}
      emptyMessage="Nothing is trending yet"
    />
  );
};
