import { z } from "zod";

export const SEARCH_RESULT_LIMIT = 40;

export const searchQuerySchema = z
  .string()
  .trim()
  .min(2, "Use at least 2 characters.")
  .max(120, "Use 120 characters or fewer.");

export function sanitizeLikePattern(input: string): string {
  return input.replace(/[\\%_]/g, (character) => `\\${character}`);
}

export function snippet(text: string | null | undefined, length = 160): string | null {
  if (!text) {
    return null;
  }

  const flat = text.replace(/\s+/g, " ").trim();
  if (flat.length === 0) {
    return null;
  }

  return flat.length > length ? `${flat.slice(0, length - 1).trimEnd()}…` : flat;
}
