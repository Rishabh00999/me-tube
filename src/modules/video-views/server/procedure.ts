import { z } from "zod";

import { createTRPCRouter, protectedProcedure } from "@/trpc/init";
import { db } from "@/db";
import { assertVideoVisible } from "@/modules/videos/server/queries";
import { videoViews } from "@/db/schema";

export const videoViewsRouter = createTRPCRouter({
    create: protectedProcedure
        .input(z.object({ videoId: z.string().uuid() }))
        .mutation(async ({ input, ctx }) => {
            const { videoId } = input;
            const { id: userId } = ctx.user;

            await assertVideoVisible(videoId, userId);

            // One view per user; watching again only moves it up in the history.
            const [videoView] = await db
                .insert(videoViews)
                .values({ userId, videoId })
                .onConflictDoUpdate({
                    target: [videoViews.userId, videoViews.videoId],
                    set: { updatedAt: new Date() },
                })
                .returning();

            return videoView;
            }),
});