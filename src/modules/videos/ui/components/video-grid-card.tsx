import Link from "next/link";

import { Skeleton } from "@/components/ui/skeleton";
import { UserAvatar } from "@/components/user-avatar";
import { UserInfo } from "@/modules/users/ui/components/user-info";

import { VideoListItem } from "../../type";
import { VideoMenu } from "./video-menu";
import { VideoMeta } from "./video-meta";
import { VideoThumbnail } from "./video-thumbnail";

interface VideoGridCardProps {
  video: VideoListItem;
  onRemove?: () => void;
}

export const VideoGridCard = ({ video, onRemove }: VideoGridCardProps) => (
  <div className="flex flex-col gap-2 w-full">
    <Link href={`/videos/${video.id}`}>
      <VideoThumbnail
        imageUrl={video.thumbnailUrl}
        previewUrl={video.previewUrl}
        title={video.title}
        duration={video.duration}
      />
    </Link>
    <div className="flex gap-3">
      <Link href={`/users/${video.user.id}`} className="shrink-0">
        <UserAvatar imageUrl={video.user.imageUrl} name={video.user.name} />
      </Link>
      <div className="min-w-0 flex-1">
        <Link href={`/videos/${video.id}`}>
          <h3 className="font-medium line-clamp-2 break-words">{video.title}</h3>
        </Link>
        <Link href={`/users/${video.user.id}`}>
          <UserInfo name={video.user.name} />
        </Link>
        <VideoMeta viewCount={video.viewCount} createdAt={video.createdAt} />
      </div>
      <VideoMenu videoId={video.id} variant="ghost" onRemove={onRemove} />
    </div>
  </div>
);

export const VideoGridCardSkeleton = () => (
  <div className="flex flex-col gap-2 w-full">
    <Skeleton className="aspect-video rounded-xl" />
    <div className="flex gap-3">
      <Skeleton className="size-9 rounded-full shrink-0" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-5 w-[90%]" />
        <Skeleton className="h-4 w-[60%]" />
      </div>
    </div>
  </div>
);
