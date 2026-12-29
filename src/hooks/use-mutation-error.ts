import { useClerk } from "@clerk/nextjs";
import { toast } from "sonner";

// Shared onError handler: signed-out users get the sign-in dialog.
export const useMutationError = () => {
  const clerk = useClerk();

  return (error: { data?: { code?: string } | null }) => {
    if (error.data?.code === "UNAUTHORIZED") {
      clerk.openSignIn();
      return;
    }

    toast.error("Something went wrong");
  };
};
