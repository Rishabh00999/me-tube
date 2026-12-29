"use client";

import Link from "next/link";

import { PageHeader } from "@/components/page-header";
import { QueryBoundary } from "@/components/query-boundary";
import { Button } from "@/components/ui/button";
import { DEFAULT_LIMIT } from "@/constants";
import { VideoGrid, VideoGridSkeleton } from "@/modules/videos/ui/components/video-grid";
import { trpc } from "@/trpc/client";

export const SubscribedView = () => (
  <div className="max-w-[2400px] mx-auto mb-10 px-4 pt-2.5 flex flex-col gap-y-6">
    <PageHeader
      title="Subscriptions"
      description="Videos from your favorite creators"
      action={
        <Button variant="secondary" size="sm" asChild>
          <Link href="/subscriptions">Manage</Link>
        </Button>
      }
    />
    <QueryBoundary fallback={<VideoGridSkeleton />}>
      <SubscribedVideos />
    </QueryBoundary>
  </div>
);

const SubscribedVideos = () => {
  const [data, query] = trpc.videos.getManySubscribed.useSuspenseInfiniteQuery(
    { limit: DEFAULT_LIMIT },
    { getNextPageParam: (lastPage) => lastPage.nextCursor }
  );

  return (
    <VideoGrid
      videos={data.pages.flatMap((page) => page.items)}
      query={query}
      emptyMessage="Subscribe to channels to see their videos here"
    />
  );
};
