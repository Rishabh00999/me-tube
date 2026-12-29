import { toast } from "sonner";

import { useMutationError } from "@/hooks/use-mutation-error";
import { trpc } from "@/trpc/client";

interface UseSubscriptionProps {
  userId: string;
  isSubscribed: boolean;
}

export const useSubscription = ({ userId, isSubscribed }: UseSubscriptionProps) => {
  const utils = trpc.useUtils();
  const onError = useMutationError();

  const onSuccess = () => {
    toast.success(isSubscribed ? "Unsubscribed" : "Subscribed");
    utils.subscriptions.getMany.invalidate();
    utils.videos.getManySubscribed.invalidate();
    utils.videos.getOne.invalidate();
    utils.users.getOne.invalidate({ id: userId });
  };

  const subscribe = trpc.subscriptions.create.useMutation({ onSuccess, onError });
  const unsubscribe = trpc.subscriptions.remove.useMutation({ onSuccess, onError });

  return {
    isPending: subscribe.isPending || unsubscribe.isPending,
    onClick: () => (isSubscribed ? unsubscribe : subscribe).mutate({ userId }),
  };
};
