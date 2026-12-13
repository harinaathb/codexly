import { NextResponse } from "next/server";

import { captureException } from "@/lib/monitoring";

export const runtime = "nodejs";

const MAX_BODY_CHARS = 2_000;

export async function POST(request: Request): Promise<NextResponse> {
  let body: unknown;

  try {
    const text = await request.text();
    if (text.length === 0 || text.length > MAX_BODY_CHARS) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }
    body = JSON.parse(text);
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  if (typeof body !== "object" || body === null) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const record = body as Record<string, unknown>;
  const message =
    typeof record.message === "string" ? record.message.slice(0, 500) : "Client error";
  const digest = typeof record.digest === "string" ? record.digest.slice(0, 100) : undefined;

  await captureException(new Error(message), { scope: "client", digest });

  return NextResponse.json({ ok: true });
}
