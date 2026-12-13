import { fileExtension } from "@/lib/validation/uploads";

export const MAX_EXTRACTED_CHARS = 20_000;

const TEXT_EXTENSIONS = new Set([
  "txt",
  "md",
  "markdown",
  "csv",
  "json",
  "log",
  "html",
  "htm",
  "xml",
  "svg",
]);

export function normalizeExtractedText(raw: string): string {
  return raw
    .replace(/\u0000/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_EXTRACTED_CHARS);
}

function readableText(value: string | string[]): string {
  return Array.isArray(value) ? value.join("\n") : value;
}

/**
 * Reads searchable text from an uploaded file.
 * Returns null when the type has no readable text or the file cannot be parsed.
 * Photo OCR is not included; it needs a separate OCR provider.
 */
export async function extractFileText(file: File): Promise<string | null> {
  const extension = fileExtension(file.name);
  if (!extension) {
    return null;
  }

  try {
    if (TEXT_EXTENSIONS.has(extension) || file.type.startsWith("text/")) {
      return normalizeExtractedText(await file.text());
    }

    if (extension === "pdf") {
      const { extractText, getDocumentProxy } = await import("unpdf");
      const bytes = new Uint8Array(await file.arrayBuffer());
      const pdf = await getDocumentProxy(bytes);
      const result = await extractText(pdf, { mergePages: true });
      return normalizeExtractedText(readableText(result.text));
    }
  } catch {
    return null;
  }

  return null;
}
