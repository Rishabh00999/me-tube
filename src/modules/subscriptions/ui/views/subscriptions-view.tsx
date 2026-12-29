"use client";

import Link from "next/link";
import { inferRouterOutputs } from "@trpc/server";

import { InfiniteScroll } from "@/components/infinite-scroll";
import { PageHeader } from "@/components/page-header";
import { QueryBoundary } from "@/components/query-boundary";
import { Skeleton } from "@/components/ui/skeleton";
import { UserAvatar } from "@/components/user-avatar";
import { DEFAULT_LIMIT } from "@/constants";
import { formatCompactNumber } from "@/lib/utils";
import { trpc } from "@/trpc/client";
import { AppRouter } from "@/trpc/routers/_app";

import { useSubscription } from "../../hooks/use-subscription";
import { SubscriptionButton } from "../components/subscription-button";

type SubscribedUser =
  inferRouterOutputs<AppRouter>["subscriptions"]["getMany"]["items"][number]["user"];

export const SubscriptionsView = () => (
  <div className="max-w-screen-md mx-auto mb-10 px-4 pt-2.5 flex flex-col gap-y-6">
    <PageHeader title="All subscriptions" description="View and manage your subscriptions" />
    <QueryBoundary fallback={<Skeleton className="h-16 w-full rounded-xl" />}>
      <SubscriptionList />
    </QueryBoundary>
  </div>
);

const SubscriptionList = () => {
  const [data, query] = trpc.subscriptions.getMany.useSuspenseInfiniteQuery(
    { limit: DEFAULT_LIMIT },
    { getNextPageParam: (lastPage) => lastPage.nextCursor }
  );
  const subscriptions = data.pages.flatMap((page) => page.items);

  if (!subscriptions.length) {
    return (
      <p className="py-16 text-center text-sm text-muted-foreground">
        You are not subscribed to anyone yet
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {subscriptions.map(({ user }) => (
        <SubscriptionItem key={user.id} user={user} />
      ))}
      <InfiniteScroll
        hasNextPage={query.hasNextPage}
        isFetchingNextpage={query.isFetchingNextPage}
        fetchNextPage={query.fetchNextPage}
      />
    </div>
  );
};

const SubscriptionItem = ({ user }: { user: SubscribedUser }) => {
  const { isPending, onClick } = useSubscription({ userId: user.id, isSubscribed: true });

  return (
    <div className="flex items-center gap-4">
      <Link href={`/users/${user.id}`} className="flex items-center gap-4 flex-1 min-w-0">
        <UserAvatar size="lg" imageUrl={user.imageUrl} name={user.name} />
        <div className="min-w-0">
          <p className="text-sm font-medium truncate">{user.name}</p>
          <p className="text-xs text-muted-foreground">
            {formatCompactNumber(user.subscriberCount)}{" "}
            {user.subscriberCount === 1 ? "subscriber" : "subscribers"}
          </p>
        </div>
      </Link>
      <SubscriptionButton size="sm" isSubscribed disabled={isPending} onClick={onClick} />
    </div>
  );
};
