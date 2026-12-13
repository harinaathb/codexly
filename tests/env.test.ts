import { afterEach, describe, expect, it } from "vitest";

import { readPublicEnv, readServerEnv, REQUIRED_ENV_VARS } from "@/lib/env";

const originalUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const originalKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const originalMaxUpload = process.env.MAX_UPLOAD_SIZE_MB;
const originalQuota = process.env.USER_STORAGE_QUOTA_MB;

function restore(): void {
  if (originalUrl === undefined) {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  } else {
    process.env.NEXT_PUBLIC_SUPABASE_URL = originalUrl;
  }

  if (originalKey === undefined) {
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  } else {
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = originalKey;
  }

  if (originalMaxUpload === undefined) {
    delete process.env.MAX_UPLOAD_SIZE_MB;
  } else {
    process.env.MAX_UPLOAD_SIZE_MB = originalMaxUpload;
  }

  if (originalQuota === undefined) {
    delete process.env.USER_STORAGE_QUOTA_MB;
  } else {
    process.env.USER_STORAGE_QUOTA_MB = originalQuota;
  }
}

afterEach(restore);

describe("readPublicEnv", () => {
  it("lists both required variables when none are set", () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    const result = readPublicEnv();
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.missing).toEqual([...REQUIRED_ENV_VARS]);
      expect(result.invalid).toEqual([]);
    }
  });

  it("treats a blank value as missing", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "   ";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "a".repeat(40);

    const result = readPublicEnv();
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.missing).toContain("NEXT_PUBLIC_SUPABASE_URL");
    }
  });

  it("rejects a URL without a scheme", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "my-project.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "a".repeat(40);

    const result = readPublicEnv();
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.invalid).toContain("NEXT_PUBLIC_SUPABASE_URL");
    }
  });

  it("accepts valid values", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "a".repeat(40);

    const result = readPublicEnv();
    expect(result.success).toBe(true);
  });
});

describe("readServerEnv", () => {
  it("uses defaults when upload limits are unset", () => {
    delete process.env.MAX_UPLOAD_SIZE_MB;
    delete process.env.USER_STORAGE_QUOTA_MB;

    const result = readServerEnv();
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.env.MAX_UPLOAD_SIZE_MB).toBe(25);
      expect(result.env.USER_STORAGE_QUOTA_MB).toBe(1024);
    }
  });

  it("rejects invalid numeric limits", () => {
    process.env.MAX_UPLOAD_SIZE_MB = "0";
    process.env.USER_STORAGE_QUOTA_MB = "abc";

    const result = readServerEnv();
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.invalid).toContain("MAX_UPLOAD_SIZE_MB");
      expect(result.invalid).toContain("USER_STORAGE_QUOTA_MB");
    }
  });
});
