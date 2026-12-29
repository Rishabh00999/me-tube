"use client";

import { QueryBoundary } from "@/components/query-boundary";
import { DEFAULT_LIMIT } from "@/constants";
import { VideoGrid, VideoGridSkeleton } from "@/modules/videos/ui/components/video-grid";
import { trpc } from "@/trpc/client";

interface HomeVideosSectionProps {
  categoryId?: string;
}

export const HomeVideosSection = ({ categoryId }: HomeVideosSectionProps) => (
  <QueryBoundary key={categoryId} fallback={<VideoGridSkeleton />}>
    <HomeVideosSectionSuspense categoryId={categoryId} />
  </QueryBoundary>
);

const HomeVideosSectionSuspense = ({ categoryId }: HomeVideosSectionProps) => {
  const [data, query] = trpc.videos.getMany.useSuspenseInfiniteQuery(
    { categoryId, limit: DEFAULT_LIMIT },
    { getNextPageParam: (lastPage) => lastPage.nextCursor }
  );

  return (
    <VideoGrid
      videos={data.pages.flatMap((page) => page.items)}
      query={query}
      emptyMessage="No videos here yet"
    />
  );
};
