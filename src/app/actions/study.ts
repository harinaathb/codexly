"use server";

import { revalidatePath } from "next/cache";

import { checkSharedRateLimit, formatRateLimitMessage } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";
import type { ItemKind, Json } from "@/lib/supabase/types";
import { firstIssue, readFormValue } from "@/lib/validation/auth";
import {
  acceptSubjectShareSchema,
  createLinkSchema,
  createModuleSchema,
  createSubjectSchema,
  deleteItemSchema,
  deleteModuleSchema,
  deleteSubjectSchema,
  renameSubjectSchema,
  sendSubjectSchema,
  subjectSharePayloadSchema,
  updateModuleSchema,
  type SubjectSharePayload,
} from "@/lib/validation/study";
import { buildStoragePath } from "@/lib/validation/uploads";

export type StudyActionResult = { ok: true; message: string } | { ok: false; message: string };

type SupabaseServerClient = Awaited<ReturnType<typeof createClient>>;

const ACTION_RATE_LIMIT = { limit: 90, windowMs: 10 * 60 * 1000 };

async function requireUser(): Promise<
  | { ok: true; supabase: SupabaseServerClient; userId: string; email: string | null }
  | { ok: false; message: string }
> {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return { ok: false, message: "Your session ended. Log in again." };
  }

  return { ok: true, supabase, userId: user.id, email: user.email ?? null };
}

async function rateLimited(
  supabase: SupabaseServerClient,
  userId: string,
  scope: string,
): Promise<string | null> {
  const key = `${scope}:${userId}`;
  const result = await checkSharedRateLimit(
    supabase,
    key,
    ACTION_RATE_LIMIT.limit,
    ACTION_RATE_LIMIT.windowMs,
  );

  if (!result.allowed) {
    return formatRateLimitMessage(result.retryAfterSeconds);
  }

  return null;
}

function mutationError(error: { code?: string } | null, fallback: string): string {
  switch (error?.code) {
    case "23505":
      return "That value is already in use.";
    case "23503":
      return "That parent record no longer exists. Refresh the page and try again.";
    case "42501":
      return "You do not have access to make that change.";
    default:
      return fallback;
  }
}

async function removeStorageFiles(supabase: SupabaseServerClient, paths: string[]): Promise<void> {
  if (paths.length === 0) {
    return;
  }

  await supabase.storage.from("vault").remove(paths);
}

async function storagePathsForModules(
  supabase: SupabaseServerClient,
  userId: string,
  moduleIds: string[],
): Promise<string[]> {
  if (moduleIds.length === 0) {
    return [];
  }

  const { data } = await supabase
    .from("items")
    .select("storage_path")
    .in("module_id", moduleIds)
    .eq("user_id", userId);

  return (data ?? [])
    .map((row) => row.storage_path)
    .filter((path): path is string => typeof path === "string" && path.length > 0);
}

function refreshVault(): void {
  revalidatePath("/dashboard", "layout");
}

export async function createSubjectAction(formData: FormData): Promise<StudyActionResult> {
  const auth = await requireUser();
  if (!auth.ok) {
    return { ok: false, message: auth.message };
  }

  const limited = await rateLimited(auth.supabase, auth.userId, "subject-create");
  if (limited) {
    return { ok: false, message: limited };
  }

  const parsed = createSubjectSchema.safeParse({ name: readFormValue(formData, "name") });
  if (!parsed.success) {
    return { ok: false, message: firstIssue(parsed.error) };
  }

  const { error } = await auth.supabase
    .from("subjects")
    .insert({ name: parsed.data.name, user_id: auth.userId });

  if (error) {
    return { ok: false, message: mutationError(error, "Could not create the subject. Try again.") };
  }

  refreshVault();
  return { ok: true, message: `Subject "${parsed.data.name}" created.` };
}

export async function renameSubjectAction(formData: FormData): Promise<StudyActionResult> {
  const auth = await requireUser();
  if (!auth.ok) {
    return { ok: false, message: auth.message };
  }

  const limited = await rateLimited(auth.supabase, auth.userId, "subject-update");
  if (limited) {
    return { ok: false, message: limited };
  }

  const parsed = renameSubjectSchema.safeParse({
    id: readFormValue(formData, "id"),
    name: readFormValue(formData, "name"),
  });
  if (!parsed.success) {
    return { ok: false, message: firstIssue(parsed.error) };
  }

  const { data, error } = await auth.supabase
    .from("subjects")
    .update({ name: parsed.data.name })
    .eq("id", parsed.data.id)
    .eq("user_id", auth.userId)
    .select("id");

  if (error) {
    return { ok: false, message: mutationError(error, "Could not rename the subject. Try again.") };
  }

  if (!data || data.length === 0) {
    return { ok: false, message: "That subject was not found." };
  }

  refreshVault();
  return { ok: true, message: "Subject renamed." };
}

export async function deleteSubjectAction(formData: FormData): Promise<StudyActionResult> {
  const auth = await requireUser();
  if (!auth.ok) {
    return { ok: false, message: auth.message };
  }

  const limited = await rateLimited(auth.supabase, auth.userId, "subject-delete");
  if (limited) {
    return { ok: false, message: limited };
  }

  const parsed = deleteSubjectSchema.safeParse({ id: readFormValue(formData, "id") });
  if (!parsed.success) {
    return { ok: false, message: firstIssue(parsed.error) };
  }

  const { data: modules, error: modulesError } = await auth.supabase
    .from("modules")
    .select("id")
    .eq("subject_id", parsed.data.id)
    .eq("user_id", auth.userId);

  if (modulesError) {
    return { ok: false, message: "Could not delete the subject. Try again." };
  }

  const moduleIds = (modules ?? []).map((module) => module.id);
  const paths = await storagePathsForModules(auth.supabase, auth.userId, moduleIds);
  await removeStorageFiles(auth.supabase, paths);

  const { data, error } = await auth.supabase
    .from("subjects")
    .delete()
    .eq("id", parsed.data.id)
    .eq("user_id", auth.userId)
    .select("id");

  if (error) {
    return { ok: false, message: mutationError(error, "Could not delete the subject. Try again.") };
  }

  if (!data || data.length === 0) {
    return { ok: false, message: "That subject was not found." };
  }

  refreshVault();
  return { ok: true, message: "Subject and all its modules deleted." };
}

export async function createModuleAction(formData: FormData): Promise<StudyActionResult> {
  const auth = await requireUser();
  if (!auth.ok) {
    return { ok: false, message: auth.message };
  }

  const limited = await rateLimited(auth.supabase, auth.userId, "module-create");
  if (limited) {
    return { ok: false, message: limited };
  }

  const parsed = createModuleSchema.safeParse({
    subjectId: readFormValue(formData, "subjectId"),
    moduleNumber: readFormValue(formData, "moduleNumber"),
    name: readFormValue(formData, "name"),
  });
  if (!parsed.success) {
    return { ok: false, message: firstIssue(parsed.error) };
  }

  const { error } = await auth.supabase.from("modules").insert({
    user_id: auth.userId,
    subject_id: parsed.data.subjectId,
    module_number: parsed.data.moduleNumber,
    name: parsed.data.name,
  });

  if (error) {
    if (error.code === "23505") {
      return { ok: false, message: "That module number is already used in this subject." };
    }
    return { ok: false, message: mutationError(error, "Could not create the module. Try again.") };
  }

  refreshVault();
  return { ok: true, message: `Module ${parsed.data.moduleNumber} created.` };
}

export async function updateModuleAction(formData: FormData): Promise<StudyActionResult> {
  const auth = await requireUser();
  if (!auth.ok) {
    return { ok: false, message: auth.message };
  }

  const limited = await rateLimited(auth.supabase, auth.userId, "module-update");
  if (limited) {
    return { ok: false, message: limited };
  }

  const parsed = updateModuleSchema.safeParse({
    id: readFormValue(formData, "id"),
    moduleNumber: readFormValue(formData, "moduleNumber"),
    name: readFormValue(formData, "name"),
  });
  if (!parsed.success) {
    return { ok: false, message: firstIssue(parsed.error) };
  }

  const { data, error } = await auth.supabase
    .from("modules")
    .update({ module_number: parsed.data.moduleNumber, name: parsed.data.name })
    .eq("id", parsed.data.id)
    .eq("user_id", auth.userId)
    .select("id");

  if (error) {
    if (error.code === "23505") {
      return { ok: false, message: "That module number is already used in this subject." };
    }
    return { ok: false, message: mutationError(error, "Could not update the module. Try again.") };
  }

  if (!data || data.length === 0) {
    return { ok: false, message: "That module was not found." };
  }

  refreshVault();
  return { ok: true, message: "Module updated." };
}

export async function deleteModuleAction(formData: FormData): Promise<StudyActionResult> {
  const auth = await requireUser();
  if (!auth.ok) {
    return { ok: false, message: auth.message };
  }

  const limited = await rateLimited(auth.supabase, auth.userId, "module-delete");
  if (limited) {
    return { ok: false, message: limited };
  }

  const parsed = deleteModuleSchema.safeParse({ id: readFormValue(formData, "id") });
  if (!parsed.success) {
    return { ok: false, message: firstIssue(parsed.error) };
  }

  const paths = await storagePathsForModules(auth.supabase, auth.userId, [parsed.data.id]);
  await removeStorageFiles(auth.supabase, paths);

  const { data, error } = await auth.supabase
    .from("modules")
    .delete()
    .eq("id", parsed.data.id)
    .eq("user_id", auth.userId)
    .select("id");

  if (error) {
    return { ok: false, message: mutationError(error, "Could not delete the module. Try again.") };
  }

  if (!data || data.length === 0) {
    return { ok: false, message: "That module was not found." };
  }

  refreshVault();
  return { ok: true, message: "Module and its contents deleted." };
}

export async function createLinkAction(formData: FormData): Promise<StudyActionResult> {
  const auth = await requireUser();
  if (!auth.ok) {
    return { ok: false, message: auth.message };
  }

  const limited = await rateLimited(auth.supabase, auth.userId, "item-link");
  if (limited) {
    return { ok: false, message: limited };
  }

  const parsed = createLinkSchema.safeParse({
    moduleId: readFormValue(formData, "moduleId"),
    title: readFormValue(formData, "title"),
    url: readFormValue(formData, "url"),
    description: readFormValue(formData, "description"),
  });
  if (!parsed.success) {
    return { ok: false, message: firstIssue(parsed.error) };
  }

  const { error } = await auth.supabase.from("items").insert({
    user_id: auth.userId,
    module_id: parsed.data.moduleId,
    kind: "link",
    title: parsed.data.title,
    url: parsed.data.url,
    description: parsed.data.description.length > 0 ? parsed.data.description : null,
  });

  if (error) {
    return { ok: false, message: mutationError(error, "Could not save the link. Try again.") };
  }

  refreshVault();
  return { ok: true, message: "LLM link saved." };
}

export async function deleteItemAction(formData: FormData): Promise<StudyActionResult> {
  const auth = await requireUser();
  if (!auth.ok) {
    return { ok: false, message: auth.message };
  }

  const limited = await rateLimited(auth.supabase, auth.userId, "item-delete");
  if (limited) {
    return { ok: false, message: limited };
  }

  const parsed = deleteItemSchema.safeParse({ id: readFormValue(formData, "id") });
  if (!parsed.success) {
    return { ok: false, message: firstIssue(parsed.error) };
  }

  const { data: item, error: readError } = await auth.supabase
    .from("items")
    .select("storage_path")
    .eq("id", parsed.data.id)
    .eq("user_id", auth.userId)
    .maybeSingle();

  if (readError) {
    return { ok: false, message: "Could not delete the item. Try again." };
  }

  if (!item) {
    return { ok: false, message: "That item was not found." };
  }

  if (item.storage_path) {
    await removeStorageFiles(auth.supabase, [item.storage_path]);
  }

  const { error } = await auth.supabase
    .from("items")
    .delete()
    .eq("id", parsed.data.id)
    .eq("user_id", auth.userId);

  if (error) {
    return { ok: false, message: mutationError(error, "Could not delete the item. Try again.") };
  }

  refreshVault();
  return { ok: true, message: "Item deleted." };
}

const SHARE_SIGNED_URL_TTL_SECONDS = 60 * 60 * 24 * 7;
const SHARE_MAX_BYTES = 100 * 1024 * 1024;
const SHARE_MAX_PAYLOAD_CHARS = 5_000_000;

type ShareSourceItem = {
  id: string;
  module_id: string;
  kind: ItemKind;
  title: string;
  description: string | null;
  url: string | null;
  storage_path: string | null;
  mime_type: string | null;
  size_bytes: number | null;
  extracted_text: string | null;
};

type ItemInsertRow = {
  id: string;
  user_id: string;
  module_id: string;
  kind: ItemKind;
  title: string;
  description: string | null;
  url: string | null;
  storage_path: string | null;
  mime_type: string | null;
  size_bytes: number | null;
  extracted_text: string | null;
};

export async function sendSubjectAction(formData: FormData): Promise<StudyActionResult> {
  const auth = await requireUser();
  if (!auth.ok) {
    return { ok: false, message: auth.message };
  }

  const limited = await rateLimited(auth.supabase, auth.userId, "subject-share");
  if (limited) {
    return { ok: false, message: limited };
  }

  const parsed = sendSubjectSchema.safeParse({
    id: readFormValue(formData, "id"),
    email: readFormValue(formData, "email"),
  });
  if (!parsed.success) {
    return { ok: false, message: firstIssue(parsed.error) };
  }

  const recipient = parsed.data.email.toLowerCase();
  if (!auth.email || recipient === auth.email.toLowerCase()) {
    return { ok: false, message: "Enter the email address of another Codexly user." };
  }

  const { data: subject, error: subjectError } = await auth.supabase
    .from("subjects")
    .select("id, name")
    .eq("id", parsed.data.id)
    .eq("user_id", auth.userId)
    .maybeSingle();

  if (subjectError) {
    return { ok: false, message: "Could not read the subject. Try again." };
  }

  if (!subject) {
    return { ok: false, message: "That subject was not found." };
  }

  const { data: modules, error: modulesError } = await auth.supabase
    .from("modules")
    .select("id, module_number, name")
    .eq("subject_id", subject.id)
    .eq("user_id", auth.userId)
    .order("module_number", { ascending: true });

  if (modulesError) {
    return { ok: false, message: "Could not read the modules. Try again." };
  }

  const moduleRows = modules ?? [];
  const moduleIds = moduleRows.map((moduleRow) => moduleRow.id);
  let items: ShareSourceItem[] = [];

  if (moduleIds.length > 0) {
    const { data, error } = await auth.supabase
      .from("items")
      .select(
        "id, module_id, kind, title, description, url, storage_path, mime_type, size_bytes, extracted_text",
      )
      .in("module_id", moduleIds)
      .eq("user_id", auth.userId);

    if (error) {
      return { ok: false, message: "Could not read the items. Try again." };
    }

    items = data ?? [];
  }

  const fileItems = items.filter((item) => item.kind !== "link" && item.storage_path);
  const totalBytes = fileItems.reduce((total, item) => total + (item.size_bytes ?? 0), 0);

  if (totalBytes > SHARE_MAX_BYTES) {
    return {
      ok: false,
      message: "This subject is larger than 100 MB. Remove some files and try again.",
    };
  }

  const signedByPath = new Map<string, string>();
  const filePaths = fileItems.flatMap((item) => (item.storage_path ? [item.storage_path] : []));

  if (filePaths.length > 0) {
    const { data: signed, error: signedError } = await auth.supabase.storage
      .from("vault")
      .createSignedUrls(filePaths, SHARE_SIGNED_URL_TTL_SECONDS);

    if (signedError) {
      return { ok: false, message: "Could not prepare the files. Try again." };
    }

    for (const entry of signed ?? []) {
      if (entry.path && entry.signedUrl) {
        signedByPath.set(entry.path, entry.signedUrl);
      }
    }
  }

  const payload: SubjectSharePayload = {
    version: 1,
    subjectName: subject.name,
    modules: moduleRows.map((moduleRow) => ({
      number: moduleRow.module_number,
      name: moduleRow.name,
      items: items
        .filter((item) => item.module_id === moduleRow.id)
        .map((item) => ({
          kind: item.kind,
          title: item.title,
          description: item.description,
          url: item.url,
          mimeType: item.mime_type,
          sizeBytes: item.size_bytes,
          extractedText: item.extracted_text,
          signedUrl: item.storage_path ? (signedByPath.get(item.storage_path) ?? null) : null,
          fileName: item.storage_path ? (item.storage_path.split("/").pop() ?? null) : null,
        })),
    })),
  };

  if (JSON.stringify(payload).length > SHARE_MAX_PAYLOAD_CHARS) {
    return { ok: false, message: "This subject is too large to send. Remove some items and try again." };
  }

  const { error } = await auth.supabase.from("subject_shares").insert({
    owner_id: auth.userId,
    subject_id: subject.id,
    subject_name: subject.name,
    recipient_email: recipient,
    payload: payload as unknown as Json,
  });

  if (error) {
    return { ok: false, message: "Could not send the subject. Try again." };
  }

  return { ok: true, message: `Subject "${subject.name}" sent to ${recipient}.` };
}

export async function acceptSubjectShareAction(formData: FormData): Promise<StudyActionResult> {
  const auth = await requireUser();
  if (!auth.ok) {
    return { ok: false, message: auth.message };
  }

  const limited = await rateLimited(auth.supabase, auth.userId, "share-accept");
  if (limited) {
    return { ok: false, message: limited };
  }

  const parsed = acceptSubjectShareSchema.safeParse({ id: readFormValue(formData, "id") });
  if (!parsed.success) {
    return { ok: false, message: firstIssue(parsed.error) };
  }

  const email = auth.email?.toLowerCase() ?? "";
  if (!email) {
    return { ok: false, message: "This account has no email address." };
  }

  const { data: share, error: shareError } = await auth.supabase
    .from("subject_shares")
    .select("id, payload, subject_name")
    .eq("id", parsed.data.id)
    .eq("recipient_email", email)
    .eq("status", "pending")
    .maybeSingle();

  if (shareError) {
    return { ok: false, message: "Could not open the share. Try again." };
  }

  if (!share) {
    return { ok: false, message: "That share was not found or was already used." };
  }

  const payloadResult = subjectSharePayloadSchema.safeParse(share.payload);
  if (!payloadResult.success) {
    return { ok: false, message: "This share is damaged. Ask the sender to send it again." };
  }

  const payload = payloadResult.data;
  const subjectId = crypto.randomUUID();
  const moduleIds = payload.modules.map(() => crypto.randomUUID());
  const uploadedPaths: string[] = [];
  const itemRows: ItemInsertRow[] = [];

  try {
    for (const [index, module] of payload.modules.entries()) {
      const moduleId = moduleIds[index];
      if (!moduleId) {
        throw new Error("Missing module id.");
      }

      for (const item of module.items) {
        const itemId = crypto.randomUUID();

        if (item.kind === "link") {
          if (!item.url) {
            throw new Error("Missing link address.");
          }

          itemRows.push({
            id: itemId,
            user_id: auth.userId,
            module_id: moduleId,
            kind: "link",
            title: item.title,
            description: item.description,
            url: item.url,
            storage_path: null,
            mime_type: null,
            size_bytes: null,
            extracted_text: null,
          });
          continue;
        }

        if (!item.signedUrl || !item.fileName || !item.sizeBytes) {
          throw new Error("Missing file data.");
        }

        const response = await fetch(item.signedUrl, { cache: "no-store" });
        if (!response.ok) {
          throw new Error("The shared file is no longer available.");
        }

        const bytes = await response.arrayBuffer();
        if (bytes.byteLength === 0) {
          throw new Error("The shared file is empty.");
        }

        const storagePath = buildStoragePath(auth.userId, moduleId, item.fileName);
        const upload = await auth.supabase.storage.from("vault").upload(storagePath, bytes, {
          cacheControl: "3600",
          contentType: item.mimeType ?? "application/octet-stream",
          upsert: false,
        });

        if (upload.error) {
          throw new Error("The shared file could not be copied.");
        }

        uploadedPaths.push(storagePath);
        itemRows.push({
          id: itemId,
          user_id: auth.userId,
          module_id: moduleId,
          kind: item.kind,
          title: item.title,
          description: item.description,
          url: null,
          storage_path: storagePath,
          mime_type: item.mimeType,
          size_bytes: bytes.byteLength,
          extracted_text: item.extractedText,
        });
      }
    }
  } catch {
    await removeStorageFiles(auth.supabase, uploadedPaths);
    return {
      ok: false,
      message: "One shared file is no longer available. Ask the sender to send the subject again.",
    };
  }

  const discardCopy = async (): Promise<void> => {
    await auth.supabase.from("subjects").delete().eq("id", subjectId).eq("user_id", auth.userId);
    await removeStorageFiles(auth.supabase, uploadedPaths);
  };

  const subjectInsert = await auth.supabase
    .from("subjects")
    .insert({ id: subjectId, user_id: auth.userId, name: payload.subjectName });

  if (subjectInsert.error) {
    await discardCopy();
    return { ok: false, message: "Could not add the subject. Try again." };
  }

  if (payload.modules.length > 0) {
    const moduleInsert = await auth.supabase.from("modules").insert(
      payload.modules.map((module, index) => ({
        id: moduleIds[index],
        user_id: auth.userId,
        subject_id: subjectId,
        module_number: module.number,
        name: module.name,
      })),
    );

    if (moduleInsert.error) {
      await discardCopy();
      return { ok: false, message: "Could not add the modules. Try again." };
    }
  }

  if (itemRows.length > 0) {
    const itemInsert = await auth.supabase.from("items").insert(itemRows);

    if (itemInsert.error) {
      await discardCopy();
      return { ok: false, message: "Could not add the items. Try again." };
    }
  }

  await auth.supabase
    .from("subject_shares")
    .update({ status: "accepted", accepted_at: new Date().toISOString() })
    .eq("id", share.id)
    .eq("recipient_email", email)
    .eq("status", "pending");

  refreshVault();
  return { ok: true, message: `Subject "${payload.subjectName}" was added to your vault.` };
}

export async function declineSubjectShareAction(formData: FormData): Promise<StudyActionResult> {
  const auth = await requireUser();
  if (!auth.ok) {
    return { ok: false, message: auth.message };
  }

  const limited = await rateLimited(auth.supabase, auth.userId, "share-decline");
  if (limited) {
    return { ok: false, message: limited };
  }

  const parsed = acceptSubjectShareSchema.safeParse({ id: readFormValue(formData, "id") });
  if (!parsed.success) {
    return { ok: false, message: firstIssue(parsed.error) };
  }

  const email = auth.email?.toLowerCase() ?? "";
  if (!email) {
    return { ok: false, message: "This account has no email address." };
  }

  const { data, error } = await auth.supabase
    .from("subject_shares")
    .update({ status: "declined", accepted_at: new Date().toISOString() })
    .eq("id", parsed.data.id)
    .eq("recipient_email", email)
    .eq("status", "pending")
    .select("id");

  if (error) {
    return { ok: false, message: "Could not set the share aside. Try again." };
  }

  if (!data || data.length === 0) {
    return { ok: false, message: "That share was not found or was already used." };
  }

  refreshVault();
  return { ok: true, message: "Share set aside." };
}
