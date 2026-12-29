import { Loader2Icon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { DEFAULT_LIMIT } from "@/constants";
import { trpc } from "@/trpc/client";

import { CommentItem } from "./comment-item";

interface CommentRepliesProps {
  videoId: string;
  parentId: string;
}

export const CommentReplies = ({ videoId, parentId }: CommentRepliesProps) => {
  const { data, isLoading, isError, hasNextPage, isFetchingNextPage, fetchNextPage } =
    trpc.comments.getMany.useInfiniteQuery(
      { videoId, parentId, limit: DEFAULT_LIMIT },
      { getNextPageParam: (lastPage) => lastPage.nextCursor }
    );

  if (isLoading) {
    return <Loader2Icon className="size-5 animate-spin text-muted-foreground mt-2" />;
  }

  if (isError) {
    return <p className="text-sm text-muted-foreground">Could not load replies</p>;
  }

  return (
    <div className="flex flex-col gap-4 mt-2">
      {data?.pages
        .flatMap((page) => page.items)
        .map((reply) => <CommentItem key={reply.id} comment={reply} />)}
      {hasNextPage && (
        <Button
          variant="ghost"
          size="sm"
          className="self-start"
          disabled={isFetchingNextPage}
          onClick={() => fetchNextPage()}
        >
          Show more replies
        </Button>
      )}
    </div>
  );
};
