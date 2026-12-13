import { z } from "zod";

const publicEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z
    .string()
    .trim()
    .min(1, "NEXT_PUBLIC_SUPABASE_URL is missing.")
    .url("NEXT_PUBLIC_SUPABASE_URL must be a valid URL."),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z
    .string()
    .trim()
    .min(20, "NEXT_PUBLIC_SUPABASE_ANON_KEY looks too short to be valid."),
});

const serverEnvSchema = z.object({
  SUPABASE_SERVICE_ROLE_KEY: z.string().trim().min(20).optional(),
  SENTRY_DSN: z.string().trim().url().optional(),
  MAX_UPLOAD_SIZE_MB: z.coerce.number().int().min(1).max(500).default(25),
  USER_STORAGE_QUOTA_MB: z.coerce.number().int().min(1).max(100_000).default(1024),
  NEXT_PUBLIC_SITE_URL: z.string().trim().url().optional(),
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;
export type ServerEnv = z.infer<typeof serverEnvSchema>;

export const REQUIRED_ENV_VARS = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
] as const;

export type EnvCheck =
  { success: true; env: PublicEnv } | { success: false; missing: string[]; invalid: string[] };

export function readPublicEnv(): EnvCheck {
  const raw = {
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  };

  const result = publicEnvSchema.safeParse(raw);
  if (result.success) {
    return { success: true, env: result.data };
  }

  const missing: string[] = [];
  const invalid: string[] = [];

  for (const issue of result.error.issues) {
    const variable = String(issue.path[0] ?? "");
    if (!variable) {
      continue;
    }
    const value = raw[variable as keyof typeof raw];
    if (!value || value.trim().length === 0) {
      if (!missing.includes(variable)) {
        missing.push(variable);
      }
    } else if (!invalid.includes(variable)) {
      invalid.push(variable);
    }
  }

  return { success: false, missing, invalid };
}

function emptyToUndefined(value: string | undefined): string | undefined {
  if (!value) {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

export function readServerEnv():
  { success: true; env: ServerEnv } | { success: false; invalid: string[] } {
  const result = serverEnvSchema.safeParse({
    SUPABASE_SERVICE_ROLE_KEY: emptyToUndefined(process.env.SUPABASE_SERVICE_ROLE_KEY),
    SENTRY_DSN: emptyToUndefined(process.env.SENTRY_DSN),
    MAX_UPLOAD_SIZE_MB: emptyToUndefined(process.env.MAX_UPLOAD_SIZE_MB),
    USER_STORAGE_QUOTA_MB: emptyToUndefined(process.env.USER_STORAGE_QUOTA_MB),
    NEXT_PUBLIC_SITE_URL: emptyToUndefined(process.env.NEXT_PUBLIC_SITE_URL),
  });

  if (result.success) {
    return { success: true, env: result.data };
  }

  const invalid = Array.from(
    new Set(
      result.error.issues
        .map((issue) => String(issue.path[0] ?? ""))
        .filter((name) => name.length > 0),
    ),
  );

  return { success: false, invalid };
}

export function isSupabaseConfigured(): boolean {
  return readPublicEnv().success;
}

const DEFAULT_MAX_UPLOAD_MB = 25;
const DEFAULT_STORAGE_QUOTA_MB = 1024;

function numberFromEnv(fallback: number) {
  return z.preprocess(
    (value) => {
      if (typeof value === "string" && value.trim() !== "") {
        return Number(value);
      }
      return fallback;
    },
    z
      .number()
      .int("Use a whole number.")
      .min(1, "Use 1 or higher.")
      .max(100_000, "Use 100000 or lower."),
  );
}

const uploadEnvSchema = z.object({
  MAX_UPLOAD_SIZE_MB: numberFromEnv(DEFAULT_MAX_UPLOAD_MB),
  USER_STORAGE_QUOTA_MB: numberFromEnv(DEFAULT_STORAGE_QUOTA_MB),
});

export type UploadLimits = {
  maxUploadMb: number;
  maxUploadBytes: number;
  quotaMb: number;
  quotaBytes: number;
};

export function readUploadLimits(): UploadLimits {
  const parsed = uploadEnvSchema.safeParse({
    MAX_UPLOAD_SIZE_MB: process.env.MAX_UPLOAD_SIZE_MB,
    USER_STORAGE_QUOTA_MB: process.env.USER_STORAGE_QUOTA_MB,
  });

  const maxUploadMb = parsed.success ? parsed.data.MAX_UPLOAD_SIZE_MB : DEFAULT_MAX_UPLOAD_MB;
  const quotaMb = parsed.success ? parsed.data.USER_STORAGE_QUOTA_MB : DEFAULT_STORAGE_QUOTA_MB;

  return {
    maxUploadMb,
    maxUploadBytes: maxUploadMb * 1024 * 1024,
    quotaMb,
    quotaBytes: quotaMb * 1024 * 1024,
  };
}
