import { NextResponse } from "next/server";

import { readUploadLimits } from "@/lib/env";
import { extractFileText } from "@/lib/extract-text";
import { checkSharedRateLimit, formatRateLimitMessage } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";
import {
  buildStoragePath,
  checkUploadFile,
  downloadFileName,
  uploadMetaSchema,
  type UploadFile,
  type UploadResult,
} from "@/lib/validation/uploads";

export const runtime = "nodejs";

function fail(message: string, status: number): NextResponse<UploadResult> {
  return NextResponse.json({ ok: false, message }, { status });
}

const SECTION_LABELS = { book: "Books", file: "Files", photo: "Photos" } as const;

export async function POST(request: Request): Promise<NextResponse<UploadResult>> {
  const supabase = await createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return fail("Your session ended. Log in again.", 401);
  }

  const limit = await checkSharedRateLimit(supabase, `upload:${user.id}`, 40, 10 * 60 * 1000);
  if (!limit.allowed) {
    return fail(formatRateLimitMessage(limit.retryAfterSeconds), 429);
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return fail("The upload could not be read. Try again.", 400);
  }

  const parsed = uploadMetaSchema.safeParse({
    moduleId: formData.get("moduleId"),
    kind: formData.get("kind"),
    title: formData.get("title"),
  });

  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Check the upload and try again.", 400);
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return fail("Choose a file to upload.", 400);
  }

  const moduleCheck = await supabase
    .from("modules")
    .select("id")
    .eq("id", parsed.data.moduleId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (moduleCheck.error) {
    return fail("Could not check the module. Try again.", 500);
  }

  if (!moduleCheck.data) {
    return fail("That module was not found.", 404);
  }

  const limits = readUploadLimits();
  const uploadFile: UploadFile = { name: file.name, size: file.size, type: file.type };
  const fileCheck = checkUploadFile(parsed.data.kind, uploadFile, limits.maxUploadBytes);

  if (!fileCheck.ok) {
    return fail(fileCheck.message, 400);
  }

  const { data: sizeRows, error: sizeError } = await supabase
    .from("items")
    .select("size_bytes")
    .eq("user_id", user.id);

  if (sizeError) {
    return fail("Could not check your storage use. Try again.", 500);
  }

  const usedBytes = (sizeRows ?? []).reduce((total, row) => total + (row.size_bytes ?? 0), 0);
  if (usedBytes + file.size > limits.quotaBytes) {
    return fail(`Your ${limits.quotaMb} MB storage limit is full. Delete something first.`, 413);
  }

  const extractedText = await extractFileText(file);
  const storagePath = buildStoragePath(user.id, parsed.data.moduleId, file.name);
  const upload = await supabase.storage.from("vault").upload(storagePath, file, {
    cacheControl: "3600",
    contentType: file.type || "application/octet-stream",
    upsert: false,
  });

  if (upload.error) {
    return fail("The file could not be uploaded. Try again.", 500);
  }

  const { error: insertError } = await supabase.from("items").insert({
    user_id: user.id,
    module_id: parsed.data.moduleId,
    kind: parsed.data.kind,
    title: parsed.data.title,
    storage_path: storagePath,
    mime_type: file.type || null,
    size_bytes: file.size,
    extracted_text: extractedText && extractedText.length > 0 ? extractedText : null,
  });

  if (insertError) {
    await supabase.storage.from("vault").remove([storagePath]);
    return fail("The file uploaded but could not be saved. Try again.", 500);
  }

  const savedName = downloadFileName(parsed.data.title, storagePath);
  return NextResponse.json({
    ok: true,
    message: `Added to ${SECTION_LABELS[parsed.data.kind]} as ${savedName}.`,
  });
}
