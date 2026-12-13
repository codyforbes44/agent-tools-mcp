import { describe, expect, it } from "vitest";
import { PLAN_LIMITS, canAdd, newInviteCode, planLimitMessage, usagePercent, voicePlanRefusal, voiceSecondsLeft } from "@/lib/plan-rules";

describe("plan limits", () => {
  it("Free allows 2 agents, Personal 10, Pro unlimited", () => {
    expect(PLAN_LIMITS.free.maxAgents).toBe(2);
    expect(PLAN_LIMITS.personal.maxAgents).toBe(10);
    expect(PLAN_LIMITS.pro.maxAgents).toBeNull();
    expect(canAdd(1, 2)).toBe(true);
    expect(canAdd(2, 2)).toBe(false);
    expect(canAdd(500, null)).toBe(true);
  });

  it("keys for scripts are Pro only and connected services start on Personal", () => {
    expect(PLAN_LIMITS.free.apiKeys).toBe(false);
    expect(PLAN_LIMITS.personal.apiKeys).toBe(false);
    expect(PLAN_LIMITS.pro.apiKeys).toBe(true);
    expect(canAdd(0, PLAN_LIMITS.free.maxServers)).toBe(false);
    expect(canAdd(2, PLAN_LIMITS.personal.maxServers)).toBe(true);
    expect(canAdd(3, PLAN_LIMITS.personal.maxServers)).toBe(false);
  });

  it("voice is not on Free and is capped by monthly minutes on paid plans", () => {
    expect(voicePlanRefusal(PLAN_LIMITS.free.voiceMinutes, 0)).toBe("Voice calls aren't included in this plan.");
    expect(voicePlanRefusal(PLAN_LIMITS.personal.voiceMinutes, 59 * 60)).toBeNull();
    expect(voicePlanRefusal(PLAN_LIMITS.personal.voiceMinutes, 60 * 60)).toBe("This month's voice minutes are used up.");
    expect(voiceSecondsLeft(60, 3590)).toBe(10);
    expect(voiceSecondsLeft(60, 99999)).toBe(0);
    expect(voiceSecondsLeft(null, 99999)).toBeNull();
    expect(voicePlanRefusal(null, 99999)).toBeNull();
  });

  it("shows usage as a share of the limit", () => {
    expect(usagePercent(1, 2)).toBe(50);
    expect(usagePercent(12, 10)).toBe(100);
    expect(usagePercent(5, null)).toBe(0);
    expect(usagePercent(0, 0)).toBe(0);
  });

  it("turns a database plan refusal into a readable message and ignores other errors", () => {
    expect(planLimitMessage({ message: "PLAN_LIMIT: your plan allows 2 active agents" })).toBe("Your plan allows 2 active agents. See the Plan page to change it.");
    expect(planLimitMessage({ message: "duplicate key value" })).toBeNull();
    expect(planLimitMessage(null)).toBeNull();
  });

  it("makes invitation codes that are long, unique and stored only as a hash", async () => {
    const a = await newInviteCode();
    const b = await newInviteCode();
    expect(a.code).toMatch(/^[0-9a-f]{48}$/);
    expect(a.hash).toMatch(/^[0-9a-f]{64}$/);
    expect(a.code).not.toBe(b.code);
    expect(a.hash).not.toContain(a.code);
  });
});
