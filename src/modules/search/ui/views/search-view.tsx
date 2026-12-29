"use client";

import { InfiniteScroll } from "@/components/infinite-scroll";
import { QueryBoundary } from "@/components/query-boundary";
import { DEFAULT_LIMIT } from "@/constants";
import { CategoriesSection } from "@/modules/home/ui/sections/categories-section";
import { VideoRowCard, VideoRowCardSkeleton } from "@/modules/videos/ui/components/video-row-card";
import { trpc } from "@/trpc/client";

interface SearchViewProps {
  query?: string;
  categoryId?: string;
}

export const SearchView = ({ query, categoryId }: SearchViewProps) => (
  <div className="max-w-[1300px] mx-auto mb-10 px-4 pt-2.5 flex flex-col gap-y-6">
    <CategoriesSection categoryId={categoryId} />
    <QueryBoundary
      key={`${query}-${categoryId}`}
      fallback={
        <div className="space-y-4">
          {Array.from({ length: 5 }).map((_, index) => (
            <VideoRowCardSkeleton key={index} />
          ))}
        </div>
      }
    >
      <SearchResults query={query} categoryId={categoryId} />
    </QueryBoundary>
  </div>
);

const SearchResults = ({ query, categoryId }: SearchViewProps) => {
  const [data, results] = trpc.search.getMany.useSuspenseInfiniteQuery(
    { query, categoryId, limit: DEFAULT_LIMIT },
    { getNextPageParam: (lastPage) => lastPage.nextCursor }
  );
  const videos = data.pages.flatMap((page) => page.items);

  if (!videos.length) {
    return (
      <p className="py-16 text-center text-sm text-muted-foreground">No results found</p>
    );
  }

  return (
    <div className="space-y-4">
      {videos.map((video) => (
        <VideoRowCard key={video.id} video={video} />
      ))}
      <InfiniteScroll
        hasNextPage={results.hasNextPage}
        isFetchingNextpage={results.isFetchingNextPage}
        fetchNextPage={results.fetchNextPage}
      />
    </div>
  );
};
