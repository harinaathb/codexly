import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { MAX_EXTRACTED_CHARS, normalizeExtractedText } from "@/lib/extract-text";
import { parseSentryDsn } from "@/lib/monitoring";
import { sanitizeLikePattern, searchQuerySchema, snippet } from "@/lib/search";

function readMigration(name: string): string {
  return readFileSync(new URL(`../supabase/migrations/${name}`, import.meta.url), "utf8");
}

const searchSql = readMigration("20261212000004_add_search.sql");
const rateLimitSql = readMigration("20261212000005_rate_limits.sql");

describe("search query schema", () => {
  it("trims a valid query", () => {
    const result = searchQuerySchema.safeParse("  algebra  ");
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toBe("algebra");
    }
  });

  it("rejects a query shorter than two characters", () => {
    expect(searchQuerySchema.safeParse("a").success).toBe(false);
  });

  it("rejects a query over 120 characters", () => {
    expect(searchQuerySchema.safeParse("a".repeat(121)).success).toBe(false);
  });
});

describe("like pattern escaping", () => {
  it("escapes percent, underscore, and backslash", () => {
    expect(sanitizeLikePattern("100%_raw\\path")).toBe("100\\%\\_raw\\\\path");
  });

  it("leaves normal words unchanged", () => {
    expect(sanitizeLikePattern("cell biology")).toBe("cell biology");
  });
});

describe("snippets", () => {
  it("flattens whitespace", () => {
    expect(snippet("line one\n\nline two")).toBe("line one line two");
  });

  it("returns null for empty text", () => {
    expect(snippet("   ")).toBeNull();
  });

  it("cuts long text and adds an ellipsis", () => {
    const result = snippet("word ".repeat(60), 40);
    expect(result).not.toBeNull();
    expect(result?.endsWith("…")).toBe(true);
    expect(result?.length).toBeLessThanOrEqual(40);
  });
});

describe("extracted text", () => {
  it("removes null bytes and extra whitespace", () => {
    expect(normalizeExtractedText("a\u0000b\n\n c ")).toBe("a b c");
  });

  it("caps the stored text", () => {
    expect(normalizeExtractedText("x".repeat(MAX_EXTRACTED_CHARS + 500)).length).toBe(
      MAX_EXTRACTED_CHARS,
    );
  });
});

describe("Sentry DSN parsing", () => {
  it("builds a store URL from a valid DSN", () => {
    const target = parseSentryDsn("https://abc123@o1.ingest.sentry.io/4567");
    expect(target?.storeUrl).toBe("https://o1.ingest.sentry.io/api/4567/store/");
    expect(target?.authHeader).toContain("sentry_key=abc123");
  });

  it("returns null for a missing or invalid DSN", () => {
    expect(parseSentryDsn(undefined)).toBeNull();
    expect(parseSentryDsn("not a dsn")).toBeNull();
    expect(parseSentryDsn("http://abc123@example.com/4567")).toBeNull();
  });
});

describe("Phase 4 migration", () => {
  it("adds a generated search vector with a GIN index", () => {
    const flat = searchSql.replace(/\s+/g, " ");
    expect(flat).toContain("add column if not exists extracted_text text;");
    expect(flat).toContain("generated always as");
    expect(flat).toContain("using gin (search_vector)");
  });
});

describe("Phase 5 migration", () => {
  it("protects the rate limit table from direct access", () => {
    const flat = rateLimitSql.replace(/\s+/g, " ");
    expect(flat).toContain("alter table public.rate_limits enable row level security;");
    expect(flat).toContain("alter table public.rate_limits force row level security;");
    expect(flat).toContain("revoke all on table public.rate_limits from anon, authenticated;");
    expect(flat).not.toContain("create policy");
  });

  it("exposes only a security definer function to logged-in users", () => {
    const flat = rateLimitSql.replace(/\s+/g, " ");
    expect(flat).toContain("security definer");
    expect(flat).toContain("set search_path = public");
    expect(flat).toContain(
      "grant execute on function public.consume_rate_limit(text, integer, integer) to authenticated;",
    );
    expect(flat).not.toContain("to anon;");
  });
});
