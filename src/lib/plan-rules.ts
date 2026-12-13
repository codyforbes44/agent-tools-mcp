// Plan limits. Mirrors public.plan_limits() in the database, which is what actually enforces them.
export type PlanId = "free" | "personal" | "pro";

export type PlanLimits = {
  /** null = unlimited */
  maxAgents: number | null;
  maxServers: number | null;
  apiKeys: boolean;
  voiceMinutes: number;
  historyDays: number;
};

export const PLAN_LIMITS: Record<PlanId, PlanLimits> = {
  free: { maxAgents: 2, maxServers: 0, apiKeys: false, voiceMinutes: 0, historyDays: 7 },
  personal: { maxAgents: 10, maxServers: 3, apiKeys: false, voiceMinutes: 60, historyDays: 90 },
  pro: { maxAgents: null, maxServers: null, apiKeys: true, voiceMinutes: 300, historyDays: 365 },
};

export const PLAN_NAMES: Record<PlanId, string> = { free: "Free", personal: "Personal", pro: "Pro" };
export const PLAN_PRICES: Record<PlanId, string> = { free: "$0", personal: "$15", pro: "$49" };
export const PLAN_IDS: readonly PlanId[] = ["free", "personal", "pro"];

export type PlanFeature = { text: string; included: boolean };

/** What a plan includes, in the order shown on the homepage and the Plan page. Missing items are listed, never hidden. */
export function planFeatures(id: PlanId): PlanFeature[] {
  const l = PLAN_LIMITS[id];
  return [
    { text: `${limitText(l.maxAgents)} agents`, included: true },
    { text: "Files, secret vault and per-agent permissions", included: true },
    { text: "Models on your own PC", included: true },
    l.maxServers === 0
      ? { text: "Connected companions or services", included: false }
      : { text: `${limitText(l.maxServers)} connected companions or services`, included: true },
    l.voiceMinutes === 0 ? { text: "Voice calls", included: false } : { text: `${l.voiceMinutes} voice minutes a month`, included: true },
    { text: "Keys for scripts", included: l.apiKeys },
    { text: l.historyDays >= 365 ? "1 year of activity history" : `${l.historyDays} days of activity history`, included: true },
  ];
}

export function isPlanId(v: unknown): v is PlanId {
  return v === "free" || v === "personal" || v === "pro";
}

export function limitText(max: number | null): string {
  return max === null ? "Unlimited" : String(max);
}

/** Whether one more may be added. */
export function canAdd(used: number, max: number | null): boolean {
  return max === null || used < max;
}

/** 0-100 for a usage bar; unlimited shows as empty. */
export function usagePercent(used: number, max: number | null): number {
  if (max === null) return 0;
  if (max <= 0) return used > 0 ? 100 : 0;
  return Math.min(100, Math.round((used / max) * 100));
}

/** Seconds of voice left this month; null = unlimited (the site admin). */
export function voiceSecondsLeft(voiceMinutes: number | null, usedSeconds: number): number | null {
  if (voiceMinutes === null) return null;
  return Math.max(0, voiceMinutes * 60 - Math.max(0, usedSeconds));
}

/** Why a voice call may not start for plan reasons, or null. */
export function voicePlanRefusal(voiceMinutes: number | null, usedSeconds: number): string | null {
  if (voiceMinutes === null) return null;
  if (voiceMinutes === 0) return "Voice calls aren't included in this plan.";
  if (voiceSecondsLeft(voiceMinutes, usedSeconds) === 0) return "This month's voice minutes are used up.";
  return null;
}

const PLAN_ERROR = /PLAN_LIMIT:\s*(.+)$/;

/** The plan message inside a database error, in the user's words, or null when it is some other error. */
export function planLimitMessage(error: unknown): string | null {
  const text = typeof error === "string" ? error : error && typeof error === "object" && "message" in error ? String((error as { message: unknown }).message) : "";
  const m = PLAN_ERROR.exec(text);
  if (!m?.[1]) return null;
  const s = m[1].trim();
  return `${s.charAt(0).toUpperCase()}${s.slice(1)}. See the Plan page to change it.`;
}

/** Random invitation code and the hash stored for it. The code itself is shown once and never saved. */
export async function newInviteCode(): Promise<{ code: string; hash: string }> {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  const code = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(code));
  const hash = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
  return { code, hash };
}
