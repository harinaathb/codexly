import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { uuidSchema } from "@/lib/validation/study";
import { downloadFileName } from "@/lib/validation/uploads";

export const runtime = "nodejs";

export async function GET(request: Request, { params }: { params: Promise<{ itemId: string }> }) {
  const { itemId } = await params;
  const parsed = uuidSchema.safeParse(itemId);

  if (!parsed.success) {
    return NextResponse.json({ error: "Item not found." }, { status: 404 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const { data: item } = await supabase
    .from("items")
    .select("id, title, storage_path")
    .eq("id", itemId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!item?.storage_path) {
    return NextResponse.json({ error: "Item not found." }, { status: 404 });
  }

  const { data: signed, error } = await supabase.storage
    .from("vault")
    .createSignedUrl(item.storage_path, 60, {
      download: downloadFileName(item.title, item.storage_path),
    });

  if (error || !signed?.signedUrl) {
    return NextResponse.json({ error: "Could not prepare the download." }, { status: 500 });
  }

  return NextResponse.redirect(signed.signedUrl);
}
