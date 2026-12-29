import Link from "next/link";

import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { UserInfo } from "@/modules/users/ui/components/user-info";

import { VideoListItem } from "../../type";
import { VideoMenu } from "./video-menu";
import { VideoMeta } from "./video-meta";
import { VideoThumbnail } from "./video-thumbnail";

interface VideoRowCardProps {
  video: VideoListItem;
  size?: "default" | "compact";
}

const thumbnailWidth = {
  default: "w-[40%] max-w-[360px]",
  compact: "w-[168px]",
};

export const VideoRowCard = ({ video, size = "default" }: VideoRowCardProps) => (
  <div className="flex gap-3 min-w-0">
    <Link
      href={`/videos/${video.id}`}
      className={cn("shrink-0", thumbnailWidth[size])}
    >
      <VideoThumbnail
        imageUrl={video.thumbnailUrl}
        previewUrl={video.previewUrl}
        title={video.title}
        duration={video.duration}
      />
    </Link>
    <div className="flex-1 min-w-0">
      <Link href={`/videos/${video.id}`}>
        <h3
          className={cn(
            "font-medium line-clamp-2 break-words",
            size === "compact" ? "text-sm" : "text-base"
          )}
        >
          {video.title}
        </h3>
      </Link>
      <Link href={`/users/${video.user.id}`}>
        <UserInfo name={video.user.name} size={size === "compact" ? "sm" : "default"} />
      </Link>
      <VideoMeta viewCount={video.viewCount} createdAt={video.createdAt} />
      {size === "default" && video.description && (
        <p className="hidden sm:line-clamp-2 text-xs text-muted-foreground mt-2">
          {video.description}
        </p>
      )}
    </div>
    <VideoMenu videoId={video.id} variant="ghost" />
  </div>
);

export const VideoRowCardSkeleton = ({
  size = "default",
}: Pick<VideoRowCardProps, "size">) => (
  <div className="flex gap-3">
    <Skeleton
      className={cn("aspect-video rounded-xl shrink-0", thumbnailWidth[size ?? "default"])}
    />
    <div className="flex-1 space-y-2">
      <Skeleton className="h-5 w-[80%]" />
      <Skeleton className="h-4 w-[50%]" />
    </div>
  </div>
);
