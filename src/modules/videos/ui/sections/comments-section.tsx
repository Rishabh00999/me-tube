"use client";

import { Loader2Icon } from "lucide-react";

import { InfiniteScroll } from "@/components/infinite-scroll";
import { QueryBoundary } from "@/components/query-boundary";
import { DEFAULT_LIMIT } from "@/constants";
import { CommentForm } from "@/modules/comments/ui/components/comment-form";
import { CommentItem } from "@/modules/comments/ui/components/comment-item";
import { trpc } from "@/trpc/client";

interface CommentsSectionProps {
  videoId: string;
}

export const CommentsSection = ({ videoId }: CommentsSectionProps) => (
  <QueryBoundary
    fallback={
      <div className="mt-6 flex justify-center">
        <Loader2Icon className="size-7 animate-spin text-muted-foreground" />
      </div>
    }
  >
    <CommentsSectionSuspense videoId={videoId} />
  </QueryBoundary>
);

const CommentsSectionSuspense = ({ videoId }: CommentsSectionProps) => {
  const [data, query] = trpc.comments.getMany.useSuspenseInfiniteQuery(
    { videoId, limit: DEFAULT_LIMIT },
    { getNextPageParam: (lastPage) => lastPage.nextCursor }
  );
  const { totalCount } = data.pages[0];

  return (
    <div className="mt-6 flex flex-col gap-6">
      <h2 className="text-xl font-bold">
        {totalCount} {totalCount === 1 ? "comment" : "comments"}
      </h2>
      <CommentForm videoId={videoId} />
      <div className="flex flex-col gap-4">
        {data.pages
          .flatMap((page) => page.items)
          .map((comment) => <CommentItem key={comment.id} comment={comment} />)}
        {totalCount > 0 && (
          <InfiniteScroll
            hasNextPage={query.hasNextPage}
            isFetchingNextpage={query.isFetchingNextPage}
            fetchNextPage={query.fetchNextPage}
          />
        )}
      </div>
    </div>
  );
};
