import { describe, expect, it } from "vitest";
import { plainServerError } from "@/lib/server-error-text";
import { planFeatures } from "@/lib/plan-rules";

describe("plainServerError", () => {
  it("explains a refused sign-in", () => {
    expect(plainServerError("HTTP 401 Unauthorized")).toMatch(/Sign-in was refused/);
  });
  it("explains an unreachable address", () => {
    expect(plainServerError("TypeError: fetch failed")).toBe("The address couldn't be reached.");
  });
  it("falls back when there is no detail", () => {
    expect(plainServerError(null)).toBe("The last check failed.");
  });
});

describe("planFeatures", () => {
  const named = (id: "free" | "personal" | "pro", text: string) => planFeatures(id).find((f) => f.text === text);
  it("lists what Free lacks as not included", () => {
    expect(named("free", "Voice calls")?.included).toBe(false);
    expect(named("free", "Connected companions or services")?.included).toBe(false);
    expect(named("free", "Keys for scripts")?.included).toBe(false);
  });
  it("includes models on your own PC on every plan", () => {
    for (const id of ["free", "personal", "pro"] as const) expect(named(id, "Models on your own PC")?.included).toBe(true);
  });
  it("includes keys for scripts only on Pro", () => {
    expect(named("personal", "Keys for scripts")?.included).toBe(false);
    expect(named("pro", "Keys for scripts")?.included).toBe(true);
  });
  it("states the voice minutes of paid plans", () => {
    expect(named("personal", "60 voice minutes a month")?.included).toBe(true);
    expect(named("pro", "300 voice minutes a month")?.included).toBe(true);
  });
});
