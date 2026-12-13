"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { friendlyAuthError } from "@/lib/auth-messages";
import { readServerEnv } from "@/lib/env";
import { checkRateLimit, formatRateLimitMessage } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";
import {
  firstIssue,
  forgotPasswordSchema,
  loginSchema,
  readFormValue,
  resendVerificationSchema,
  resetPasswordSchema,
  signUpSchema,
} from "@/lib/validation/auth";

export type AuthActionResult = { ok: true; message: string } | { ok: false; message: string };

const RATE_LIMITS = {
  login: { limit: 15, windowMs: 10 * 60 * 1000 },
  signup: { limit: 10, windowMs: 15 * 60 * 1000 },
  forgot: { limit: 6, windowMs: 15 * 60 * 1000 },
  resend: { limit: 6, windowMs: 15 * 60 * 1000 },
  reset: { limit: 10, windowMs: 15 * 60 * 1000 },
} as const;

type RateLimitScope = keyof typeof RATE_LIMITS;

async function clientAddress(): Promise<string> {
  const requestHeaders = await headers();
  const forwarded = requestHeaders.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() ?? "unknown";
  }
  return requestHeaders.get("x-real-ip") ?? "local";
}

async function rateLimit(scope: RateLimitScope): Promise<string | null> {
  const config = RATE_LIMITS[scope];
  const key = `${scope}:${await clientAddress()}`;
  const result = checkRateLimit(key, config.limit, config.windowMs);

  if (!result.allowed) {
    return formatRateLimitMessage(result.retryAfterSeconds);
  }

  return null;
}

async function requestOrigin(): Promise<string> {
  const serverEnv = readServerEnv();
  if (serverEnv.success && serverEnv.env.NEXT_PUBLIC_SITE_URL) {
    return serverEnv.env.NEXT_PUBLIC_SITE_URL.replace(/\/+$/, "");
  }

  const requestHeaders = await headers();
  const rawHost = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
  const host = rawHost?.split(",")[0]?.trim();
  const rawProto = requestHeaders.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const protocol =
    rawProto === "http" || rawProto === "https"
      ? rawProto
      : process.env.NODE_ENV === "production"
        ? "https"
        : "http";

  if (!host || !/^[a-zA-Z0-9.-]+(:\d{1,5})?$/.test(host)) {
    return "http://localhost:3000";
  }

  return `${protocol}://${host}`;
}

export async function signInAction(formData: FormData): Promise<AuthActionResult> {
  const limited = await rateLimit("login");
  if (limited) {
    return { ok: false, message: limited };
  }

  const parsed = loginSchema.safeParse({
    email: readFormValue(formData, "email"),
    password: readFormValue(formData, "password"),
  });

  if (!parsed.success) {
    return { ok: false, message: firstIssue(parsed.error) };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);

  if (error) {
    return { ok: false, message: friendlyAuthError(error.message) };
  }

  redirect("/dashboard");
}

export async function signUpAction(formData: FormData): Promise<AuthActionResult> {
  const limited = await rateLimit("signup");
  if (limited) {
    return { ok: false, message: limited };
  }

  const parsed = signUpSchema.safeParse({
    email: readFormValue(formData, "email"),
    password: readFormValue(formData, "password"),
    confirmPassword: readFormValue(formData, "confirmPassword"),
  });

  if (!parsed.success) {
    return { ok: false, message: firstIssue(parsed.error) };
  }

  const supabase = await createClient();
  const origin = await requestOrigin();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent("/dashboard?verified=1")}`,
    },
  });

  if (error) {
    return { ok: false, message: friendlyAuthError(error.message) };
  }

  if (data.session) {
    redirect("/dashboard");
  }

  redirect(`/verify-email?email=${encodeURIComponent(parsed.data.email)}`);
}

export async function signOutAction(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function forgotPasswordAction(formData: FormData): Promise<AuthActionResult> {
  const limited = await rateLimit("forgot");
  if (limited) {
    return { ok: false, message: limited };
  }

  const parsed = forgotPasswordSchema.safeParse({
    email: readFormValue(formData, "email"),
  });

  if (!parsed.success) {
    return { ok: false, message: firstIssue(parsed.error) };
  }

  const supabase = await createClient();
  const origin = await requestOrigin();
  await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${origin}/auth/callback?next=/reset-password`,
  });

  return {
    ok: true,
    message:
      "If that email has an account, a reset link is on its way. Check your inbox and spam folder.",
  };
}

export async function resetPasswordAction(formData: FormData): Promise<AuthActionResult> {
  const limited = await rateLimit("reset");
  if (limited) {
    return { ok: false, message: limited };
  }

  const parsed = resetPasswordSchema.safeParse({
    password: readFormValue(formData, "password"),
    confirmPassword: readFormValue(formData, "confirmPassword"),
  });

  if (!parsed.success) {
    return { ok: false, message: firstIssue(parsed.error) };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });

  if (error) {
    return { ok: false, message: friendlyAuthError(error.message) };
  }

  redirect("/dashboard?notice=password-updated");
}

export async function resendVerificationAction(formData: FormData): Promise<AuthActionResult> {
  const limited = await rateLimit("resend");
  if (limited) {
    return { ok: false, message: limited };
  }

  const parsed = resendVerificationSchema.safeParse({
    email: readFormValue(formData, "email"),
  });

  if (!parsed.success) {
    return { ok: false, message: firstIssue(parsed.error) };
  }

  const supabase = await createClient();
  const origin = await requestOrigin();
  await supabase.auth.resend({
    type: "signup",
    email: parsed.data.email,
    options: {
      emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent("/dashboard?verified=1")}`,
    },
  });

  return {
    ok: true,
    message: "If that address still needs verification, a new link is on its way.",
  };
}
