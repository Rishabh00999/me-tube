import { ThumbsDownIcon, ThumbsUpIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useMutationError } from "@/hooks/use-mutation-error";
import { cn, formatCompactNumber } from "@/lib/utils";
import { trpc } from "@/trpc/client";

import { VideoGetOneOutput } from "../../type";

interface VideoReactionsProps {
  videoId: string;
  likes: number;
  dislikes: number;
  viewerReaction: VideoGetOneOutput["viewerReaction"];
}

export const VideoReactions = ({
  videoId,
  likes,
  dislikes,
  viewerReaction,
}: VideoReactionsProps) => {
  const utils = trpc.useUtils();
  const toggle = trpc.reactions.toggleVideo.useMutation({
    onSuccess: () => {
      utils.videos.getOne.invalidate({ id: videoId });
      utils.playlists.getLiked.invalidate();
    },
    onError: useMutationError(),
  });

  return (
    <div className="flex items-center flex-none">
      <Button
        variant="secondary"
        aria-label="Like"
        aria-pressed={viewerReaction === "like"}
        className="rounded-l-full rounded-r-none gap-2 pr-4"
        disabled={toggle.isPending}
        onClick={() => toggle.mutate({ videoId, type: "like" })}
      >
        <ThumbsUpIcon className={cn("size-5", viewerReaction === "like" && "fill-black")} />
        {formatCompactNumber(likes)}
      </Button>
      <Separator orientation="vertical" className="h-7" />
      <Button
        variant="secondary"
        aria-label="Dislike"
        aria-pressed={viewerReaction === "dislike"}
        className="rounded-l-none rounded-r-full pl-3"
        disabled={toggle.isPending}
        onClick={() => toggle.mutate({ videoId, type: "dislike" })}
      >
        <ThumbsDownIcon className={cn("size-5", viewerReaction === "dislike" && "fill-black")} />
        {formatCompactNumber(dislikes)}
      </Button>
    </div>
  );
};
