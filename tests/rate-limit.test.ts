import { describe, expect, it } from "vitest";
import { checkRateLimit, clearAllRateLimits } from "@/lib/rate-limit";

const OPTIONS = { limit: 3, windowMs: 60_000 };

describe("lib/rate-limit", () => {
  it("mengizinkan permintaan selama masih di bawah batas", () => {
    clearAllRateLimits();
    expect(checkRateLimit("a", OPTIONS, 1000).allowed).toBe(true);
    expect(checkRateLimit("a", OPTIONS, 2000).allowed).toBe(true);
    expect(checkRateLimit("a", OPTIONS, 3000).allowed).toBe(true);
  });

  it("menolak permintaan setelah batas terlampaui", () => {
    clearAllRateLimits();
    checkRateLimit("b", OPTIONS, 1000);
    checkRateLimit("b", OPTIONS, 2000);
    checkRateLimit("b", OPTIONS, 3000);
    const blocked = checkRateLimit("b", OPTIONS, 4000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
  });

  it("mengatur ulang setelah jendela waktu berakhir", () => {
    clearAllRateLimits();
    checkRateLimit("c", OPTIONS, 1_000);
    checkRateLimit("c", OPTIONS, 2_000);
    checkRateLimit("c", OPTIONS, 3_000);
    expect(checkRateLimit("c", OPTIONS, 4_000).allowed).toBe(false);
    // lewati jendela: resetAt = 1000 + 60000 = 61000
    expect(checkRateLimit("c", OPTIONS, 61_000).allowed).toBe(true);
  });

  it("memisahkan penghitung per identifier", () => {
    clearAllRateLimits();
    checkRateLimit("user-a", OPTIONS, 1000);
    expect(checkRateLimit("user-b", OPTIONS, 1000).allowed).toBe(true);
    expect(checkRateLimit("user-b", OPTIONS, 2000).remaining).toBe(1);
  });
});