import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export const formatDuration = (duration: number) => {
  const seconds = Math.floor((duration % 60000) / 1000);
  const minutes = Math.floor((duration % 3600000) / 60000);
  const hours = Math.floor(duration / 3600000);
  return `${hours ? `${hours}:` : ""}${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
};

export const snakeCaseToTitle = (str:string) => {
  return str.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());
};
export const formatCompactNumber = (value: number) =>
  Intl.NumberFormat("en", { notation: "compact" }).format(value);

export const getClerkUserName = (
  firstName?: string | null,
  lastName?: string | null
) => [firstName, lastName].filter(Boolean).join(" ") || "User";
