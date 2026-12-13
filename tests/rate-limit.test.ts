import { describe, expect, it } from "vitest";

import { checkRateLimit, formatRateLimitMessage, resetRateLimit } from "@/lib/rate-limit";

describe("checkRateLimit", () => {
  it("allows requests up to the limit, then blocks", () => {
    const key = `test-${Math.random()}`;
    const now = 1_000_000;

    expect(checkRateLimit(key, 2, 60_000, now).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 60_000, now + 1).allowed).toBe(true);

    const blocked = checkRateLimit(key, 2, 60_000, now + 2);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
  });

  it("allows requests again after the window ends", () => {
    const key = `test-${Math.random()}`;
    const now = 2_000_000;

    expect(checkRateLimit(key, 1, 10_000, now).allowed).toBe(true);
    expect(checkRateLimit(key, 1, 10_000, now + 9_999).allowed).toBe(false);
    expect(checkRateLimit(key, 1, 10_000, now + 10_001).allowed).toBe(true);
  });

  it("tracks keys separately", () => {
    const first = `test-${Math.random()}`;
    const second = `test-${Math.random()}`;

    expect(checkRateLimit(first, 1, 10_000).allowed).toBe(true);
    expect(checkRateLimit(first, 1, 10_000).allowed).toBe(false);
    expect(checkRateLimit(second, 1, 10_000).allowed).toBe(true);
  });

  it("can reset a key", () => {
    const key = `test-${Math.random()}`;
    expect(checkRateLimit(key, 1, 10_000).allowed).toBe(true);
    expect(checkRateLimit(key, 1, 10_000).allowed).toBe(false);

    resetRateLimit(key);
    expect(checkRateLimit(key, 1, 10_000).allowed).toBe(true);
  });
});

describe("formatRateLimitMessage", () => {
  it("uses a minute for a short wait", () => {
    expect(formatRateLimitMessage(20)).toContain("about a minute");
  });

  it("uses minutes for a longer wait", () => {
    expect(formatRateLimitMessage(180)).toContain("about 3 minutes");
  });
});
