"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ListVideoIcon, PlusIcon } from "lucide-react";

import { InfiniteScroll } from "@/components/infinite-scroll";
import { PageHeader } from "@/components/page-header";
import { QueryBoundary } from "@/components/query-boundary";
import { Button } from "@/components/ui/button";
import { DEFAULT_LIMIT } from "@/constants";
import { THUMBNAIL_FALLBACK } from "@/modules/videos/constants";
import { VideoGridSkeleton } from "@/modules/videos/ui/components/video-grid";
import { trpc } from "@/trpc/client";

import { PlaylistCreateModal } from "../components/playlist-create-modal";

export const PlaylistsView = () => {
  const [createOpen, setCreateOpen] = useState(false);

  return (
    <div className="max-w-[2400px] mx-auto mb-10 px-4 pt-2.5 flex flex-col gap-y-6">
      <PlaylistCreateModal open={createOpen} onOpenChange={setCreateOpen} />
      <PageHeader
        title="Playlists"
        description="Collections you have created"
        action={
          <Button
            variant="outline"
            size="icon"
            className="rounded-full"
            aria-label="Create playlist"
            onClick={() => setCreateOpen(true)}
          >
            <PlusIcon />
          </Button>
        }
      />
      <QueryBoundary fallback={<VideoGridSkeleton />}>
        <PlaylistGrid />
      </QueryBoundary>
    </div>
  );
};

const PlaylistGrid = () => {
  const [data, query] = trpc.playlists.getMany.useSuspenseInfiniteQuery(
    { limit: DEFAULT_LIMIT },
    { getNextPageParam: (lastPage) => lastPage.nextCursor }
  );
  const playlists = data.pages.flatMap((page) => page.items);

  if (!playlists.length) {
    return (
      <p className="py-16 text-center text-sm text-muted-foreground">
        You have no playlists yet
      </p>
    );
  }

  return (
    <div>
      <div className="grid gap-4 gap-y-10 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
        {playlists.map((playlist) => (
          <Link key={playlist.id} href={`/playlists/${playlist.id}`} className="flex flex-col gap-2">
            <div className="relative aspect-video rounded-xl overflow-hidden">
              <Image
                src={playlist.thumbnailUrl ?? THUMBNAIL_FALLBACK}
                alt=""
                fill
                sizes="(min-width: 1280px) 25vw, (min-width: 640px) 50vw, 100vw"
                className="object-cover"
              />
              <div className="absolute bottom-2 right-2 flex items-center gap-1 px-1 py-0.5 rounded bg-black/80 text-white text-xs font-medium">
                <ListVideoIcon className="size-3.5" />
                {playlist.videoCount} {playlist.videoCount === 1 ? "video" : "videos"}
              </div>
            </div>
            <h3 className="font-medium line-clamp-2 break-words">{playlist.name}</h3>
          </Link>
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
