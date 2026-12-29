import { useState } from "react";
import Link from "next/link";
import { useAuth, useClerk } from "@clerk/nextjs";
import { inferRouterOutputs } from "@trpc/server";
import { formatDistanceToNow } from "date-fns";
import {
  ChevronDownIcon,
  ChevronUpIcon,
  MessageSquareIcon,
  MoreVerticalIcon,
  ThumbsDownIcon,
  ThumbsUpIcon,
  Trash2Icon,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { UserAvatar } from "@/components/user-avatar";
import { useMutationError } from "@/hooks/use-mutation-error";
import { cn, formatCompactNumber } from "@/lib/utils";
import { trpc } from "@/trpc/client";
import { AppRouter } from "@/trpc/routers/_app";

import { CommentForm } from "./comment-form";
import { CommentReplies } from "./comment-replies";

type Comment = inferRouterOutputs<AppRouter>["comments"]["getMany"]["items"][number];

export const CommentItem = ({ comment }: { comment: Comment }) => {
  const { id, videoId, viewerReaction } = comment;
  const isReply = !!comment.parentId;

  const clerk = useClerk();
  const { userId: clerkUserId } = useAuth();
  const utils = trpc.useUtils();
  const onError = useMutationError();
  const [isReplyOpen, setIsReplyOpen] = useState(false);
  const [areRepliesOpen, setAreRepliesOpen] = useState(false);

  const invalidate = () => utils.comments.getMany.invalidate({ videoId });

  const react = trpc.reactions.toggleComment.useMutation({ onSuccess: invalidate, onError });
  const remove = trpc.comments.remove.useMutation({
    onSuccess: () => {
      toast.success("Comment deleted");
      invalidate();
    },
    onError,
  });

  return (
    <div className="flex gap-4">
      <Link href={`/users/${comment.user.id}`} className="shrink-0">
        <UserAvatar
          size={isReply ? "sm" : "lg"}
          imageUrl={comment.user.imageUrl}
          name={comment.user.name}
        />
      </Link>
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline gap-2">
          <Link href={`/users/${comment.user.id}`} className="text-sm font-medium truncate">
            {comment.user.name}
          </Link>
          <span className="text-xs text-muted-foreground shrink-0" suppressHydrationWarning>
            {formatDistanceToNow(comment.createdAt, { addSuffix: true })}
          </span>
        </div>
        <p className="text-sm whitespace-pre-wrap break-words">{comment.value}</p>
        <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
          <Button
            variant="ghost"
            size="icon"
            className="size-8"
            aria-label="Like comment"
            aria-pressed={viewerReaction === "like"}
            disabled={react.isPending}
            onClick={() => react.mutate({ commentId: id, type: "like" })}
          >
            <ThumbsUpIcon className={cn(viewerReaction === "like" && "fill-black")} />
          </Button>
          <span>{formatCompactNumber(comment.likeCount)}</span>
          <Button
            variant="ghost"
            size="icon"
            className="size-8"
            aria-label="Dislike comment"
            aria-pressed={viewerReaction === "dislike"}
            disabled={react.isPending}
            onClick={() => react.mutate({ commentId: id, type: "dislike" })}
          >
            <ThumbsDownIcon className={cn(viewerReaction === "dislike" && "fill-black")} />
          </Button>
          <span>{formatCompactNumber(comment.dislikeCount)}</span>
          {!isReply && (
            <Button
              variant="ghost"
              size="sm"
              className="h-8"
              onClick={() => (clerkUserId ? setIsReplyOpen(true) : clerk.openSignIn())}
            >
              <MessageSquareIcon />
              Reply
            </Button>
          )}
        </div>
        {isReplyOpen && (
          <div className="mt-3">
            <CommentForm
              videoId={videoId}
              parentId={id}
              onCancel={() => setIsReplyOpen(false)}
              onSuccess={() => {
                setIsReplyOpen(false);
                setAreRepliesOpen(true);
              }}
            />
          </div>
        )}
        {comment.replyCount > 0 && (
          <Button
            variant="ghost"
            size="sm"
            className="text-blue-600 hover:text-blue-600 -ml-3"
            aria-expanded={areRepliesOpen}
            onClick={() => setAreRepliesOpen((open) => !open)}
          >
            {areRepliesOpen ? <ChevronUpIcon /> : <ChevronDownIcon />}
            {comment.replyCount} {comment.replyCount === 1 ? "reply" : "replies"}
          </Button>
        )}
        {areRepliesOpen && comment.replyCount > 0 && (
          <CommentReplies videoId={videoId} parentId={id} />
        )}
      </div>
      {clerkUserId === comment.user.clerkId && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="size-8 shrink-0" aria-label="Comment options">
              <MoreVerticalIcon />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem
              disabled={remove.isPending}
              onClick={() => remove.mutate({ id })}
            >
              <Trash2Icon className="size-4 mr-2" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
};
