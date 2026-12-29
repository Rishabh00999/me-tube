import { useState } from "react";
import { Loader2Icon, PlusIcon, SquareCheckIcon, SquareIcon } from "lucide-react";

import { ResponsiveModal } from "@/components/responsive-modal";
import { Button } from "@/components/ui/button";
import { useMutationError } from "@/hooks/use-mutation-error";
import { trpc } from "@/trpc/client";

import { PlaylistCreateModal } from "./playlist-create-modal";

interface PlaylistAddModalProps {
  videoId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const PlaylistAddModal = ({ videoId, open, onOpenChange }: PlaylistAddModalProps) => {
  const utils = trpc.useUtils();
  const onError = useMutationError();
  const [createOpen, setCreateOpen] = useState(false);

  const { data, isLoading, hasNextPage, isFetchingNextPage, fetchNextPage } =
    trpc.playlists.getManyForVideo.useInfiniteQuery(
      { videoId, limit: 20 },
      { getNextPageParam: (lastPage) => lastPage.nextCursor }
    );
  const playlists = data?.pages.flatMap((page) => page.items) ?? [];

  const onSuccess = (_: unknown, { playlistId }: { playlistId: string }) => {
    utils.playlists.getManyForVideo.invalidate({ videoId });
    utils.playlists.getMany.invalidate();
    utils.playlists.getVideos.invalidate({ playlistId });
  };
  const add = trpc.playlists.addVideo.useMutation({ onSuccess, onError });
  const remove = trpc.playlists.removeVideo.useMutation({ onSuccess, onError });

  return (
    <>
      <PlaylistCreateModal open={createOpen} onOpenChange={setCreateOpen} />
      <ResponsiveModal title="Add to playlist" open={open} onOpenChange={onOpenChange}>
        <div className="flex flex-col gap-1 max-h-[50vh] overflow-y-auto p-4 md:p-0">
          {isLoading && (
            <Loader2Icon className="size-5 animate-spin text-muted-foreground self-center" />
          )}
          {!isLoading && !playlists.length && (
            <p className="text-sm text-muted-foreground py-2">You have no playlists yet</p>
          )}
          {playlists.map((playlist) => (
            <Button
              key={playlist.id}
              variant="ghost"
              className="justify-start shrink-0"
              role="checkbox"
              aria-checked={playlist.containsVideo}
              disabled={add.isPending || remove.isPending}
              onClick={() =>
                (playlist.containsVideo ? remove : add).mutate({
                  playlistId: playlist.id,
                  videoId,
                })
              }
            >
              {playlist.containsVideo ? <SquareCheckIcon /> : <SquareIcon />}
              <span className="truncate">{playlist.name}</span>
            </Button>
          ))}
          {hasNextPage && (
            <Button
              variant="link"
              size="sm"
              disabled={isFetchingNextPage}
              onClick={() => fetchNextPage()}
            >
              Load more
            </Button>
          )}
          <Button variant="outline" className="mt-2 shrink-0" onClick={() => setCreateOpen(true)}>
            <PlusIcon />
            New playlist
          </Button>
        </div>
      </ResponsiveModal>
    </>
  );
};
