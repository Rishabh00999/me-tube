import { formatDistanceToNow } from "date-fns";

import { formatCompactNumber } from "@/lib/utils";

interface VideoMetaProps {
  viewCount: number;
  createdAt: Date;
}

export const VideoMeta = ({ viewCount, createdAt }: VideoMetaProps) => (
  <p className="text-xs text-muted-foreground line-clamp-1" suppressHydrationWarning>
    {formatCompactNumber(viewCount)} {viewCount === 1 ? "view" : "views"} •{" "}
    {formatDistanceToNow(createdAt, { addSuffix: true })}
  </p>
);
