import { z } from "zod";

export const UPLOAD_KINDS = ["book", "file", "photo"] as const;

export type UploadKindValue = (typeof UPLOAD_KINDS)[number];

export type UploadResult = { ok: true; message: string } | { ok: false; message: string };

const BOOK_EXTENSIONS = ["pdf", "epub"] as const;
const PHOTO_EXTENSIONS = ["jpg", "jpeg", "png", "webp", "gif"] as const;

const BLOCKED_FILE_EXTENSIONS = new Set([
  "app",
  "bat",
  "cmd",
  "com",
  "dll",
  "exe",
  "jar",
  "msi",
  "pif",
  "ps1",
  "scr",
  "vbs",
]);

export function fileExtension(fileName: string): string | null {
  const lastDot = fileName.lastIndexOf(".");
  if (lastDot <= 0 || lastDot === fileName.length - 1) {
    return null;
  }

  const extension = fileName.slice(lastDot + 1).toLowerCase();
  return /^[a-z0-9]{1,10}$/.test(extension) ? extension : null;
}

export function sanitizeFileName(fileName: string): string {
  const base = fileName.split(/[/\\]/).pop() ?? "file";
  const cleaned = base.replace(/[^A-Za-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "");
  return cleaned.slice(0, 100) || "file";
}

export function buildStoragePath(userId: string, moduleId: string, fileName: string): string {
  const extension = fileExtension(fileName);
  const objectId = globalThis.crypto.randomUUID();
  return `${userId}/${moduleId}/${objectId}${extension ? `.${extension}` : ""}`;
}

export function downloadFileName(title: string, storagePath: string): string {
  const extension = fileExtension(storagePath) ?? "bin";
  const base = title
    .replace(/[^A-Za-z0-9._ -]+/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 80);
  return `${base || "codexly-download"}.${extension}`;
}

export type UploadFile = {
  name: string;
  size: number;
  type: string;
};

export type FileCheck = { ok: true; extension: string } | { ok: false; message: string };

export function checkUploadFile(
  kind: UploadKindValue,
  file: UploadFile,
  maxBytes: number,
): FileCheck {
  if (file.size <= 0) {
    return { ok: false, message: "That file is empty." };
  }

  if (file.size > maxBytes) {
    return {
      ok: false,
      message: `That file is larger than the ${Math.floor(maxBytes / (1024 * 1024))} MB limit.`,
    };
  }

  const extension = fileExtension(file.name);
  if (!extension) {
    return { ok: false, message: "That file needs a name with an extension." };
  }

  if (kind === "book" && !BOOK_EXTENSIONS.includes(extension as (typeof BOOK_EXTENSIONS)[number])) {
    return { ok: false, message: "Books must be PDF or EPUB files." };
  }

  if (
    kind === "photo" &&
    !PHOTO_EXTENSIONS.includes(extension as (typeof PHOTO_EXTENSIONS)[number])
  ) {
    return { ok: false, message: "Photos must be JPG, PNG, WEBP, or GIF files." };
  }

  if (kind === "file" && BLOCKED_FILE_EXTENSIONS.has(extension)) {
    return { ok: false, message: "That file type is not allowed in the vault." };
  }

  return { ok: true, extension };
}

export const uploadMetaSchema = z.object({
  moduleId: z.string().uuid("That module could not be found."),
  kind: z.enum(UPLOAD_KINDS),
  title: z.string().trim().min(1, "Enter a title.").max(200, "Use 200 characters or fewer."),
});

export function formatBytes(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
