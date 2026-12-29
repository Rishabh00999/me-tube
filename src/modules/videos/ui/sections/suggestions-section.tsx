"use client";

import { InfiniteScroll } from "@/components/infinite-scroll";
import { QueryBoundary } from "@/components/query-boundary";
import { DEFAULT_LIMIT } from "@/constants";
import { trpc } from "@/trpc/client";

import { VideoRowCard, VideoRowCardSkeleton } from "../components/video-row-card";

interface SuggestionsSectionProps {
  videoId: string;
  isManual?: boolean;
}

export const SuggestionsSection = (props: SuggestionsSectionProps) => (
  <QueryBoundary
    fallback={
      <div className="space-y-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <VideoRowCardSkeleton key={index} size="compact" />
        ))}
      </div>
    }
  >
    <SuggestionsSectionSuspense {...props} />
  </QueryBoundary>
);

const SuggestionsSectionSuspense = ({ videoId, isManual }: SuggestionsSectionProps) => {
  const [data, query] = trpc.suggestions.getMany.useSuspenseInfiniteQuery(
    { videoId, limit: DEFAULT_LIMIT },
    { getNextPageParam: (lastPage) => lastPage.nextCursor }
  );
  const videos = data.pages.flatMap((page) => page.items);

  if (!videos.length) {
    return <p className="text-sm text-muted-foreground">No related videos yet</p>;
  }

  return (
    <div className="space-y-3">
      {videos.map((video) => (
        <VideoRowCard key={video.id} video={video} size="compact" />
      ))}
      <InfiniteScroll
        isManual={isManual}
        hasNextPage={query.hasNextPage}
        isFetchingNextpage={query.isFetchingNextPage}
        fetchNextPage={query.fetchNextPage}
      />
    </div>
  );
};
