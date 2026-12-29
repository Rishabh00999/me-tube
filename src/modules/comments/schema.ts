import { z } from "zod";

export const commentValueSchema = z
  .string()
  .trim()
  .min(1, "Write something first")
  .max(2000, "Comments are limited to 2000 characters");
