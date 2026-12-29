"use client";

import { useState } from "react";
import Link from "next/link";
import { useAuth, useClerk } from "@clerk/nextjs";
import { Edit2Icon } from "lucide-react";

import { QueryBoundary } from "@/components/query-boundary";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { UserAvatar } from "@/components/user-avatar";
import { DEFAULT_LIMIT } from "@/constants";
import { cn, formatCompactNumber } from "@/lib/utils";
import { useSubscription } from "@/modules/subscriptions/hooks/use-subscription";
import { SubscriptionButton } from "@/modules/subscriptions/ui/components/subscription-button";
import { VideoGrid, VideoGridSkeleton } from "@/modules/videos/ui/components/video-grid";
import { trpc } from "@/trpc/client";

import { BannerUploadModal } from "../components/banner-upload-modal";

interface UserViewProps {
  userId: string;
}

export const UserView = ({ userId }: UserViewProps) => (
  <div className="max-w-[1300px] mx-auto mb-10 px-4 pt-2.5 flex flex-col gap-y-6">
    <QueryBoundary
      errorMessage="Channel not found"
      fallback={<Skeleton className="h-[15vh] md:h-[25vh] w-full rounded-xl" />}
    >
      <UserProfile userId={userId} />
    </QueryBoundary>
    <Separator />
    <QueryBoundary fallback={<VideoGridSkeleton />}>
      <UserVideos userId={userId} />
    </QueryBoundary>
  </div>
);

const UserProfile = ({ userId }: UserViewProps) => {
  const clerk = useClerk();
  const { userId: clerkUserId, isLoaded } = useAuth();
  const [bannerModalOpen, setBannerModalOpen] = useState(false);
  const [user] = trpc.users.getOne.useSuspenseQuery({ id: userId });
  const { isPending, onClick } = useSubscription({
    userId,
    isSubscribed: user.viewerSubscribed,
  });
  const isOwner = clerkUserId === user.clerkId;

  return (
    <div>
      <div
        className={cn(
          "relative h-[15vh] md:h-[25vh] min-h-[120px] w-full rounded-xl bg-cover bg-center",
          "bg-gradient-to-r from-gray-100 to-gray-200"
        )}
        style={user.bannerUrl ? { backgroundImage: `url(${user.bannerUrl})` } : undefined}
      >
        {isOwner && (
          <>
            <BannerUploadModal
              userId={userId}
              open={bannerModalOpen}
              onOpenChange={setBannerModalOpen}
            />
            <Button
              size="icon"
              className="absolute top-4 right-4 rounded-full bg-black/50 hover:bg-black/60"
              aria-label="Change banner"
              onClick={() => setBannerModalOpen(true)}
            >
              <Edit2Icon className="text-white" />
            </Button>
          </>
        )}
      </div>
      <div className="flex items-center gap-4 py-6">
        <UserAvatar
          size="xl"
          imageUrl={user.imageUrl}
          name={user.name}
          className={cn(
            "size-20 md:size-40",
            isOwner && "cursor-pointer hover:opacity-80 transition-opacity"
          )}
          onClick={isOwner ? () => clerk.openUserProfile() : undefined}
        />
        <div className="min-w-0">
          <h1 className="text-xl md:text-4xl font-bold break-words">{user.name}</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {formatCompactNumber(user.subscriberCount)}{" "}
            {user.subscriberCount === 1 ? "subscriber" : "subscribers"} •{" "}
            {formatCompactNumber(user.videoCount)} {user.videoCount === 1 ? "video" : "videos"}
          </p>
          {isOwner ? (
            <Button variant="secondary" className="rounded-full mt-3" asChild>
              <Link href="/studio">Go to studio</Link>
            </Button>
          ) : (
            <SubscriptionButton
              className="mt-3"
              isSubscribed={user.viewerSubscribed}
              disabled={isPending || !isLoaded}
              onClick={onClick}
            />
          )}
        </div>
      </div>
    </div>
  );
};

const UserVideos = ({ userId }: UserViewProps) => {
  const [data, query] = trpc.videos.getMany.useSuspenseInfiniteQuery(
    { userId, limit: DEFAULT_LIMIT },
    { getNextPageParam: (lastPage) => lastPage.nextCursor }
  );

  return (
    <VideoGrid
      videos={data.pages.flatMap((page) => page.items)}
      query={query}
      emptyMessage="This channel has no public videos yet"
    />
  );
};
