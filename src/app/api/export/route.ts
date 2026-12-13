import { NextResponse } from "next/server";

import { captureException } from "@/lib/monitoring";
import { checkSharedRateLimit, formatRateLimitMessage } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<NextResponse> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const limit = await checkSharedRateLimit(supabase, `export:${user.id}`, 10, 10 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: formatRateLimitMessage(limit.retryAfterSeconds) },
      { status: 429 },
    );
  }

  const [subjectsResult, modulesResult, itemsResult] = await Promise.all([
    supabase.from("subjects").select("id, name, created_at").order("name", { ascending: true }),
    supabase
      .from("modules")
      .select("id, subject_id, module_number, name, created_at")
      .order("module_number", { ascending: true }),
    supabase
      .from("items")
      .select(
        "id, module_id, kind, title, description, url, storage_path, mime_type, size_bytes, created_at",
      )
      .order("created_at", { ascending: true }),
  ]);

  if (subjectsResult.error || modulesResult.error || itemsResult.error) {
    await captureException(subjectsResult.error ?? modulesResult.error ?? itemsResult.error, {
      scope: "export",
    });
    return NextResponse.json({ error: "Could not build the export. Try again." }, { status: 500 });
  }

  const exportedAt = new Date().toISOString();
  const datePart = exportedAt.slice(0, 10);
  const payload = {
    app: "Codexly",
    version: 1,
    exported_at: exportedAt,
    note: "This file lists your subjects, modules, and item metadata. It does not include file contents.",
    subjects: subjectsResult.data ?? [],
    modules: modulesResult.data ?? [],
    items: itemsResult.data ?? [],
  };

  return new NextResponse(JSON.stringify(payload, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="codexly-vault-${datePart}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
