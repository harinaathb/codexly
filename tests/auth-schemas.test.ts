import { describe, expect, it } from "vitest";

import {
  emailSchema,
  forgotPasswordSchema,
  loginSchema,
  resendVerificationSchema,
  resetPasswordSchema,
  sanitizeRedirectPath,
  signUpSchema,
} from "@/lib/validation/auth";

describe("emailSchema", () => {
  it("trims whitespace and accepts a normal address", () => {
    const result = emailSchema.safeParse("  study@example.com  ");
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toBe("study@example.com");
    }
  });

  it("rejects an empty value", () => {
    expect(emailSchema.safeParse("").success).toBe(false);
  });

  it("rejects a malformed address", () => {
    expect(emailSchema.safeParse("not-an-email").success).toBe(false);
  });
});

describe("signUpSchema", () => {
  const valid = {
    email: "study@example.com",
    password: "module1notes",
    confirmPassword: "module1notes",
  };

  it("accepts a valid signup", () => {
    expect(signUpSchema.safeParse(valid).success).toBe(true);
  });

  it("reports mismatched passwords on the confirm field", () => {
    const result = signUpSchema.safeParse({ ...valid, confirmPassword: "different1" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.path).toEqual(["confirmPassword"]);
    }
  });

  it("requires at least 8 characters", () => {
    const result = signUpSchema.safeParse({ ...valid, password: "abc1", confirmPassword: "abc1" });
    expect(result.success).toBe(false);
  });

  it("requires a number", () => {
    const result = signUpSchema.safeParse({
      ...valid,
      password: "onlyletters",
      confirmPassword: "onlyletters",
    });
    expect(result.success).toBe(false);
  });

  it("requires a letter", () => {
    const result = signUpSchema.safeParse({
      ...valid,
      password: "12345678",
      confirmPassword: "12345678",
    });
    expect(result.success).toBe(false);
  });
});

describe("loginSchema", () => {
  it("accepts an email and password", () => {
    expect(loginSchema.safeParse({ email: "study@example.com", password: "secret1" }).success).toBe(
      true,
    );
  });

  it("rejects an empty password", () => {
    expect(loginSchema.safeParse({ email: "study@example.com", password: "" }).success).toBe(false);
  });

  it("rejects a password over 72 characters", () => {
    expect(
      loginSchema.safeParse({ email: "study@example.com", password: `a1${"x".repeat(71)}` })
        .success,
    ).toBe(false);
  });
});

describe("forgotPasswordSchema and resetPasswordSchema", () => {
  it("accepts a valid reset request", () => {
    expect(forgotPasswordSchema.safeParse({ email: "study@example.com" }).success).toBe(true);
  });

  it("accepts a matching new password", () => {
    expect(
      resetPasswordSchema.safeParse({ password: "newpass1", confirmPassword: "newpass1" }).success,
    ).toBe(true);
  });

  it("rejects a mismatched new password", () => {
    expect(
      resetPasswordSchema.safeParse({ password: "newpass1", confirmPassword: "newpass2" }).success,
    ).toBe(false);
  });

  it("validates resend verification email", () => {
    expect(resendVerificationSchema.safeParse({ email: "study@example.com" }).success).toBe(true);
    expect(resendVerificationSchema.safeParse({ email: "invalid" }).success).toBe(false);
  });
});

describe("sanitizeRedirectPath", () => {
  it("allows safe relative paths and query parameters", () => {
    expect(sanitizeRedirectPath("/dashboard")).toBe("/dashboard");
    expect(sanitizeRedirectPath("/dashboard?verified=1")).toBe("/dashboard?verified=1");
  });

  it("rejects external, protocol-relative, and backslash redirect payloads", () => {
    expect(sanitizeRedirectPath(null)).toBe("/dashboard");
    expect(sanitizeRedirectPath("")).toBe("/dashboard");
    expect(sanitizeRedirectPath("https://evil.example/phish")).toBe("/dashboard");
    expect(sanitizeRedirectPath("//evil.example")).toBe("/dashboard");
    expect(sanitizeRedirectPath("/\\evil.example")).toBe("/dashboard");
    expect(sanitizeRedirectPath("/dashboard\r\nSet-Cookie: a=b")).toBe("/dashboard");
  });
});
