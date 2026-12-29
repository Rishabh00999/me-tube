import { useAuth, useClerk, useUser } from "@clerk/nextjs";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { UserAvatar } from "@/components/user-avatar";
import { useMutationError } from "@/hooks/use-mutation-error";
import { trpc } from "@/trpc/client";

import { commentValueSchema } from "../../schema";

const formSchema = z.object({ value: commentValueSchema });

interface CommentFormProps {
  videoId: string;
  parentId?: string;
  onSuccess?: () => void;
  onCancel?: () => void;
}

export const CommentForm = ({ videoId, parentId, onSuccess, onCancel }: CommentFormProps) => {
  const clerk = useClerk();
  const { isLoaded, isSignedIn } = useAuth();
  const { user } = useUser();
  const utils = trpc.useUtils();
  const isReply = !!parentId;

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { value: "" },
  });

  const create = trpc.comments.create.useMutation({
    onSuccess: () => {
      utils.comments.getMany.invalidate({ videoId });
      form.reset();
      toast.success(isReply ? "Reply added" : "Comment added");
      onSuccess?.();
    },
    onError: useMutationError(),
  });

  return (
    <Form {...form}>
      <form
        className="flex gap-4"
        onSubmit={form.handleSubmit(({ value }) => create.mutate({ videoId, parentId, value }))}
      >
        <UserAvatar
          size={isReply ? "sm" : "lg"}
          imageUrl={user?.imageUrl || "/user-placeholder.svg"}
          name={user?.fullName || "User"}
        />
        <div className="flex-1">
          <FormField
            name="value"
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <FormControl>
                  <Textarea
                    {...field}
                    aria-label={isReply ? "Reply" : "Comment"}
                    placeholder={isReply ? "Reply to this comment..." : "Add a comment..."}
                    className="resize-none min-h-0"
                    rows={2}
                    onFocus={() => {
                      if (isLoaded && !isSignedIn) clerk.openSignIn();
                    }}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="flex justify-end gap-2 mt-2">
            {onCancel && (
              <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
                Cancel
              </Button>
            )}
            <Button type="submit" size="sm" disabled={create.isPending}>
              {isReply ? "Reply" : "Comment"}
            </Button>
          </div>
        </div>
      </form>
    </Form>
  );
};
