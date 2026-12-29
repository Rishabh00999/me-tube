import { z } from "zod";

export const playlistNameSchema = z
  .string()
  .trim()
  .min(1, "Name is required")
  .max(100, "Name is limited to 100 characters");
