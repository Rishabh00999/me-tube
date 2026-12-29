import { redirect } from "next/navigation";

import { trpc } from "@/trpc/server";

export const dynamic = "force-dynamic";

const Page = async () => {
  const { id } = await trpc.users.getCurrent();

  redirect(`/users/${id}`);
};

export default Page;
