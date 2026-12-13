import { describe, expect, it } from "vitest";

import {
  buildStoragePath,
  checkUploadFile,
  downloadFileName,
  fileExtension,
  formatBytes,
  sanitizeFileName,
  uploadMetaSchema,
} from "@/lib/validation/uploads";

const MB = 1024 * 1024;

describe("fileExtension", () => {
  it("reads a lowercase extension", () => {
    expect(fileExtension("Notes.PDF")).toBe("pdf");
  });

  it("rejects names without an extension", () => {
    expect(fileExtension("notes")).toBeNull();
    expect(fileExtension(".hidden")).toBeNull();
    expect(fileExtension("notes.")).toBeNull();
  });
});

describe("sanitizeFileName", () => {
  it("removes path parts and unsafe characters", () => {
    expect(sanitizeFileName("../../my file (1).pdf")).toBe("my-file-1-.pdf");
  });

  it("falls back to a safe name", () => {
    expect(sanitizeFileName("///")).toBe("file");
  });
});

describe("buildStoragePath", () => {
  it("uses the user and module folders with a random object id", () => {
    const path = buildStoragePath("user-1", "module-1", "book.pdf");
    const parts = path.split("/");

    expect(parts).toHaveLength(3);
    expect(parts[0]).toBe("user-1");
    expect(parts[1]).toBe("module-1");
    expect(parts[2]).toMatch(/^[0-9a-f-]{36}\.pdf$/);
  });

  it("keeps no extension when the name has none", () => {
    const path = buildStoragePath("user-1", "module-1", "notes");
    expect(path.endsWith(".pdf")).toBe(false);
    expect(path.split("/")[2]).toMatch(/^[0-9a-f-]{36}$/);
  });
});

describe("downloadFileName", () => {
  it("builds a readable name with the stored extension", () => {
    expect(downloadFileName("Algebra Notes", "a/b/c.pdf")).toBe("Algebra-Notes.pdf");
  });

  it("falls back when the title is unusable", () => {
    expect(downloadFileName("!!!", "a/b/c.pdf")).toBe("codexly-download.pdf");
  });
});

describe("checkUploadFile", () => {
  it("accepts a PDF book", () => {
    const result = checkUploadFile("book", { name: "book.pdf", size: 1000, type: "" }, MB);
    expect(result).toEqual({ ok: true, extension: "pdf" });
  });

  it("rejects a non-book file in the book section", () => {
    const result = checkUploadFile("book", { name: "book.txt", size: 1000, type: "" }, MB);
    expect(result.ok).toBe(false);
  });

  it("rejects an unsupported photo", () => {
    const result = checkUploadFile("photo", { name: "shot.bmp", size: 1000, type: "" }, MB);
    expect(result.ok).toBe(false);
  });

  it("rejects blocked file types", () => {
    const result = checkUploadFile("file", { name: "setup.exe", size: 1000, type: "" }, MB);
    expect(result.ok).toBe(false);
  });

  it("rejects empty and oversized files", () => {
    expect(checkUploadFile("file", { name: "a.txt", size: 0, type: "" }, MB).ok).toBe(false);
    expect(checkUploadFile("file", { name: "a.txt", size: 2 * MB, type: "" }, MB).ok).toBe(false);
  });
});

describe("uploadMetaSchema", () => {
  it("accepts valid metadata", () => {
    const parsed = uploadMetaSchema.safeParse({
      moduleId: "6f0c1e1c-6f0f-4f0f-8f0f-0f0f0f0f0f0f",
      kind: "book",
      title: "Book",
    });
    expect(parsed.success).toBe(true);
  });

  it("rejects an unknown kind and a blank title", () => {
    expect(
      uploadMetaSchema.safeParse({
        moduleId: "6f0c1e1c-6f0f-4f0f-8f0f-0f0f0f0f0f0f",
        kind: "video",
        title: "Book",
      }).success,
    ).toBe(false);

    expect(
      uploadMetaSchema.safeParse({
        moduleId: "6f0c1e1c-6f0f-4f0f-8f0f-0f0f0f0f0f0f",
        kind: "book",
        title: "   ",
      }).success,
    ).toBe(false);
  });
});

describe("formatBytes", () => {
  it("formats small and large values", () => {
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(2048)).toBe("2.0 KB");
    expect(formatBytes(5 * MB)).toBe("5.0 MB");
  });
});
