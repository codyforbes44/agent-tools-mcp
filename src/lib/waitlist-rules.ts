import { z } from "zod";

export const AUDIENCES = [
  { value: "personal", label: "Myself" },
  { value: "builder", label: "Building for others" },
] as const;

export const PLANS = [
  { value: "free", name: "Free", price: "$0", per: "", blurb: "Try it with a couple of agents.", features: ["2 agents", "Files and secret vault", "Per-agent permissions", "7 days of activity history"] },
  { value: "personal", name: "Personal", price: "$15", per: "/month", blurb: "For the agents and companions you rely on.", features: ["10 agents", "3 connected companions or services", "60 voice minutes a month", "Models on your own PC", "90 days of activity history"] },
  { value: "pro", name: "Pro", price: "$49", per: "/month", blurb: "For people building with many agents.", features: ["Unlimited agents", "Unlimited connected services", "300 voice minutes a month", "Keys for scripts", "1 year of activity history"] },
] as const;

export type PlanValue = (typeof PLANS)[number]["value"] | "undecided";
export type AudienceValue = (typeof AUDIENCES)[number]["value"];

/** Owner emails stop after this many sign-ups in one hour; sign-ups are still saved. */
export const WAITLIST_EMAILS_PER_HOUR = 20;

export const waitlistInput = z.object({
  email: z.string().trim().toLowerCase().min(3, "Enter your email address.").max(255, "That email is too long.").email("Enter a valid email address."),
  name: z.string().trim().max(100, "Keep the name under 100 characters.").default(""),
  audience: z.enum(["personal", "builder"]).default("personal"),
  plan: z.enum(["free", "personal", "pro", "undecided"]).default("undecided"),
  note: z.string().trim().max(1000, "Keep the note under 1,000 characters.").default(""),
  /** Hidden field a person leaves empty. */
  trap: z.string().max(200).default(""),
});
export type WaitlistInput = z.infer<typeof waitlistInput>;

export function planLabel(value: string): string {
  return PLANS.find((p) => p.value === value)?.name ?? "Undecided";
}
export function audienceLabel(value: string): string {
  return AUDIENCES.find((a) => a.value === value)?.label ?? "Myself";
}

/** A sign-up counts as a repeat when the database refuses the same email twice. */
export function isDuplicateSignup(code: string | undefined): boolean {
  return code === "23505";
}

export function shouldEmailOwner(o: { trap: string; signupsLastHour: number }): boolean {
  return o.trap === "" && o.signupsLastHour < WAITLIST_EMAILS_PER_HOUR;
}

function cell(value: string): string {
  // Spreadsheets run cells that start with these characters as formulas.
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

export type WaitlistRow = { email: string; name: string | null; audience: string; plan_interest: string; note: string | null; created_at: string };

export function waitlistCsv(rows: readonly WaitlistRow[]): string {
  const lines = [["Email", "Name", "For", "Plan", "Note", "Joined"].map(cell).join(",")];
  for (const r of rows) {
    lines.push([r.email, r.name ?? "", audienceLabel(r.audience), planLabel(r.plan_interest), r.note ?? "", r.created_at].map(cell).join(","));
  }
  return lines.join("\r\n");
}
