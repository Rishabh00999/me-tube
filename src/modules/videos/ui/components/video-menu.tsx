"use client";

import { useState } from "react";
import { useAuth, useClerk } from "@clerk/nextjs";
import { ListPlusIcon, MoreVerticalIcon, ShareIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PlaylistAddModal } from "@/modules/playlists/ui/components/playlist-add-modal";

interface VideoMenuProps {
  videoId: string;
  variant?: "ghost" | "secondary";
  onRemove?: () => void;
}

export const VideoMenu = ({ videoId, variant = "ghost", onRemove }: VideoMenuProps) => {
  const clerk = useClerk();
  const { isSignedIn } = useAuth();
  const [playlistModalOpen, setPlaylistModalOpen] = useState(false);

  const onShare = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/videos/${videoId}`);
      toast.success("Link copied to the clipboard");
    } catch {
      toast.error("Could not copy the link");
    }
  };

  const onAddToPlaylist = () => {
    if (!isSignedIn) return clerk.openSignIn();
    setPlaylistModalOpen(true);
  };

  return (
    <>
      {playlistModalOpen && (
        <PlaylistAddModal videoId={videoId} open onOpenChange={setPlaylistModalOpen} />
      )}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant={variant} size="icon" className="rounded-full shrink-0" aria-label="Video options">
            <MoreVerticalIcon />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={onShare}>
            <ShareIcon className="mr-2 size-4" />
            Share
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onAddToPlaylist}>
            <ListPlusIcon className="mr-2 size-4" />
            Add to playlist
          </DropdownMenuItem>
          {onRemove && (
            <DropdownMenuItem onClick={onRemove}>
              <Trash2Icon className="mr-2 size-4" />
              Remove
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
};
