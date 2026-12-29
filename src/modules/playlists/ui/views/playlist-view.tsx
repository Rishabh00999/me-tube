"use client";

import { useRouter } from "next/navigation";
import { Trash2Icon } from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/page-header";
import { QueryBoundary } from "@/components/query-boundary";
import { Button } from "@/components/ui/button";
import { DEFAULT_LIMIT } from "@/constants";
import { useMutationError } from "@/hooks/use-mutation-error";
import { VideoGrid, VideoGridSkeleton } from "@/modules/videos/ui/components/video-grid";
import { trpc } from "@/trpc/client";

interface PlaylistViewProps {
  playlistId: string;
}

export const PlaylistView = ({ playlistId }: PlaylistViewProps) => (
  <div className="max-w-[2400px] mx-auto mb-10 px-4 pt-2.5">
    <QueryBoundary fallback={<VideoGridSkeleton />} errorMessage="Playlist not found">
      <PlaylistViewSuspense playlistId={playlistId} />
    </QueryBoundary>
  </div>
);

const PlaylistViewSuspense = ({ playlistId }: PlaylistViewProps) => {
  const router = useRouter();
  const utils = trpc.useUtils();
  const onError = useMutationError();

  const [playlist] = trpc.playlists.getOne.useSuspenseQuery({ id: playlistId });
  const [data, query] = trpc.playlists.getVideos.useSuspenseInfiniteQuery(
    { playlistId, limit: DEFAULT_LIMIT },
    { getNextPageParam: (lastPage) => lastPage.nextCursor }
  );

  const removePlaylist = trpc.playlists.remove.useMutation({
    onSuccess: () => {
      toast.success("Playlist deleted");
      utils.playlists.getMany.invalidate();
      router.push("/playlists");
    },
    onError,
  });

  const removeVideo = trpc.playlists.removeVideo.useMutation({
    onSuccess: () => {
      toast.success("Removed from playlist");
      utils.playlists.getVideos.invalidate({ playlistId });
      utils.playlists.getMany.invalidate();
      utils.playlists.getManyForVideo.invalidate();
    },
    onError,
  });

  return (
    <div className="flex flex-col gap-y-6">
      <PageHeader
        title={playlist.name}
        action={
          <Button
            variant="outline"
            size="icon"
            className="rounded-full shrink-0"
            aria-label="Delete playlist"
            disabled={removePlaylist.isPending}
            onClick={() => {
              if (window.confirm(`Delete the playlist "${playlist.name}"?`)) {
                removePlaylist.mutate({ id: playlistId });
              }
            }}
          >
            <Trash2Icon />
          </Button>
        }
      />
      <VideoGrid
        videos={data.pages.flatMap((page) => page.items)}
        query={query}
        emptyMessage="This playlist is empty"
        onRemove={(videoId) => removeVideo.mutate({ playlistId, videoId })}
      />
    </div>
  );
};
