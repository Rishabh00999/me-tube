"use client";

import { cn } from "@/lib/utils";
import { trpc } from "@/trpc/client";

import { QueryBoundary } from "@/components/query-boundary";
import { Skeleton } from "@/components/ui/skeleton";

import { VideoPlayer } from "../components/video-player";
import { VideoBanner } from "../components/video-banner";
import { VideoTopRow } from "../components/video-top-row";
import { useAuth } from "@clerk/nextjs";


interface VideoSectionProps{
    videoId: string;
}

export const VideoSection = ({ videoId }: VideoSectionProps) =>{
    return(
        <QueryBoundary
            errorMessage="This video is private or does not exist."
            fallback={
                <div className="flex flex-col gap-4">
                    <Skeleton className="aspect-video w-full rounded-xl"/>
                    <Skeleton className="h-6 w-2/3"/>
                    <Skeleton className="h-10 w-1/3"/>
                    <Skeleton className="h-24 w-full rounded-xl"/>
                </div>
            }
        >
            <VideoSectionSuspense videoId={videoId}/>
        </QueryBoundary>
    )
};

const VideoSectionSuspense = ({ videoId }: VideoSectionProps ) => {
    const { isSignedIn } = useAuth();
    const utils = trpc.useUtils();
    const [video] = trpc.videos.getOne.useSuspenseQuery({ id: videoId });

    const createView = trpc.videoViews.create.useMutation({
        onSuccess: () => {
            utils.videos.getOne.invalidate({ id: videoId });
            utils.playlists.getHistory.invalidate();
        },
    });

    const handlePlay = () => {
        if (!isSignedIn) return;

        createView.mutate({ videoId })
    };

    return (
        <>
            <div className={cn(
                "aspect-video bg-black rounded-xl overflow-hidden relative",
                video.muxStatus !== "ready" && "rounded-b-none",
            )}>
                <VideoPlayer
                    autoPlay
                    onPlay={handlePlay}
                    playbackId={video.muxPlaybackId}
                    thumbnailUrl={video.thumbnailUrl}
                />
            </div>
            <VideoBanner status={video.muxStatus}/>
            <VideoTopRow video={video}/>
        </>
    )
}