import { inferRouterOutputs } from "@trpc/server";

import { AppRouter } from "@/trpc/routers/_app";

type VideosOutput = inferRouterOutputs<AppRouter>["videos"];

export type VideoGetOneOutput = VideosOutput["getOne"];
export type VideoListItem = VideosOutput["getMany"]["items"][number];
