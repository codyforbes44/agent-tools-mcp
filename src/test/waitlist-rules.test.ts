import { describe, expect, it } from "vitest";
import { WAITLIST_EMAILS_PER_HOUR, isDuplicateSignup, shouldEmailOwner, waitlistCsv, waitlistInput } from "@/lib/waitlist-rules";

describe("waitlist sign-up rules", () => {
  it("requires a valid email and tidies it", () => {
    expect(waitlistInput.safeParse({ email: "not-an-email" }).success).toBe(false);
    expect(waitlistInput.safeParse({ email: "" }).success).toBe(false);
    expect(waitlistInput.parse({ email: "  Cody@Example.COM " }).email).toBe("cody@example.com");
  });

  it("makes everything but the email optional", () => {
    expect(waitlistInput.parse({ email: "a@b.co" })).toEqual({ email: "a@b.co", name: "", audience: "personal", plan: "undecided", note: "", trap: "" });
  });

  it("caps the name, note and email lengths and refuses unknown plans", () => {
    expect(waitlistInput.safeParse({ email: "a@b.co", name: "x".repeat(101) }).success).toBe(false);
    expect(waitlistInput.safeParse({ email: "a@b.co", note: "x".repeat(1001) }).success).toBe(false);
    expect(waitlistInput.safeParse({ email: `${"x".repeat(252)}@b.co` }).success).toBe(false);
    expect(waitlistInput.safeParse({ email: "a@b.co", plan: "enterprise" }).success).toBe(false);
  });

  it("treats a repeated email as already joined, not as a failure", () => {
    expect(isDuplicateSignup("23505")).toBe(true);
    expect(isDuplicateSignup("42501")).toBe(false);
    expect(isDuplicateSignup(undefined)).toBe(false);
  });

  it("emails the owner only for real people and below the hourly cap", () => {
    expect(shouldEmailOwner({ trap: "", signupsLastHour: 0 })).toBe(true);
    expect(shouldEmailOwner({ trap: "Acme", signupsLastHour: 0 })).toBe(false);
    expect(shouldEmailOwner({ trap: "", signupsLastHour: WAITLIST_EMAILS_PER_HOUR })).toBe(false);
  });

  it("exports a spreadsheet file that cannot run formulas", () => {
    const csv = waitlistCsv([{ email: "a@b.co", name: '=HYPERLINK("x")', audience: "builder", plan_interest: "pro", note: 'said "hi", twice', created_at: "2026-12-13T00:00:00Z" }]);
    const lines = csv.split("\r\n");
    expect(lines[0]).toBe('"Email","Name","For","Plan","Note","Joined"');
    expect(lines[1]).toBe('"a@b.co","\'=HYPERLINK(""x"")","Building for others","Pro","said ""hi"", twice","2026-12-13T00:00:00Z"');
  });
});
