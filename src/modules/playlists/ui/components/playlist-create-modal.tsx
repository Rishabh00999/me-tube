import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { ResponsiveModal } from "@/components/responsive-modal";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useMutationError } from "@/hooks/use-mutation-error";
import { trpc } from "@/trpc/client";

import { playlistNameSchema } from "../../schema";

const formSchema = z.object({ name: playlistNameSchema });

interface PlaylistCreateModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const PlaylistCreateModal = ({ open, onOpenChange }: PlaylistCreateModalProps) => {
  const utils = trpc.useUtils();
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { name: "" },
  });

  const create = trpc.playlists.create.useMutation({
    onSuccess: () => {
      utils.playlists.getMany.invalidate();
      utils.playlists.getManyForVideo.invalidate();
      toast.success("Playlist created");
      form.reset();
      onOpenChange(false);
    },
    onError: useMutationError(),
  });

  return (
    <ResponsiveModal title="Create a playlist" open={open} onOpenChange={onOpenChange}>
      <Form {...form}>
        <form
          className="flex flex-col gap-4 p-4 md:p-0"
          onSubmit={form.handleSubmit((values) => create.mutate(values))}
        >
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Name</FormLabel>
                <FormControl>
                  <Input {...field} placeholder="My favorite videos" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button type="submit" className="self-end" disabled={create.isPending}>
            Create
          </Button>
        </form>
      </Form>
    </ResponsiveModal>
  );
};
