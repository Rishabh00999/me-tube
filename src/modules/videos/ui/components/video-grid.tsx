import { InfiniteScroll } from "@/components/infinite-scroll";

import { VideoListItem } from "../../type";
import { VideoGridCard, VideoGridCardSkeleton } from "./video-grid-card";

const gridClassName =
  "grid gap-4 gap-y-10 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5";

interface VideoGridProps {
  videos: VideoListItem[];
  query: {
    hasNextPage: boolean;
    isFetchingNextPage: boolean;
    fetchNextPage: () => void;
  };
  emptyMessage: string;
  onRemove?: (videoId: string) => void;
}

export const VideoGrid = ({ videos, query, emptyMessage, onRemove }: VideoGridProps) => {
  if (!videos.length && !query.hasNextPage) {
    return (
      <p className="py-16 text-center text-sm text-muted-foreground">{emptyMessage}</p>
    );
  }

  return (
    <div>
      <div className={gridClassName}>
        {videos.map((video) => (
          <VideoGridCard
            key={video.id}
            video={video}
            onRemove={onRemove && (() => onRemove(video.id))}
          />
        ))}
      </div>
      <InfiniteScroll
        hasNextPage={query.hasNextPage}
        isFetchingNextpage={query.isFetchingNextPage}
        fetchNextPage={query.fetchNextPage}
      />
    </div>
  );
};

export const VideoGridSkeleton = () => (
  <div className={gridClassName}>
    {Array.from({ length: 10 }).map((_, index) => (
      <VideoGridCardSkeleton key={index} />
    ))}
  </div>
);
