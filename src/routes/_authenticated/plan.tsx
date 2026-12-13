import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Check } from "lucide-react";
import { planUsageQuery } from "@/lib/hub-queries";
import { PLAN_IDS, PLAN_LIMITS, PLAN_NAMES, PLAN_PRICES, isPlanId, limitText, usagePercent, type PlanId } from "@/lib/plan-rules";
import { pageHead } from "@/lib/head";
import { PageHeader } from "@/components/hub/AppShell";
import { Section } from "@/components/hub/blocks";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/plan")({
  head: () => pageHead("Plan", "Your plan, what it includes and how much you have used."),
  loader: ({ context }) => context.queryClient.ensureQueryData(planUsageQuery),
  component: PlanPage,
});

function Meter({ label, used, max, unit, to }: { label: string; used: number; max: number | null; unit?: string; to?: "/agents" | "/remote-servers" }) {
  const pct = usagePercent(used, max);
  const full = max !== null && used >= max;
  return (
    <div className="rounded-lg border bg-card p-4">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-2">
        <p className="truncate text-sm font-medium">{to ? <Link to={to} className="hover:underline">{label}</Link> : label}</p>
        <p className="text-sm tabular-nums text-muted-foreground">
          <span className={cn("font-semibold text-foreground", full && "text-warning")}>{used}</span> / {limitText(max)}{unit ? ` ${unit}` : ""}
        </p>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
        <div className={cn("h-full rounded-full", full ? "bg-warning" : "bg-primary")} style={{ width: `${pct}%` }} />
      </div>
      {full && <p className="mt-2 text-xs text-warning">You've reached this plan's limit.</p>}
    </div>
  );
}

function features(id: PlanId): string[] {
  const l = PLAN_LIMITS[id];
  return [
    `${limitText(l.maxAgents)} agents`,
    l.maxServers === 0 ? "No connected services" : `${limitText(l.maxServers)} connected companions or services`,
    l.voiceMinutes === 0 ? "No voice calls" : `${l.voiceMinutes} voice minutes a month`,
    l.apiKeys ? "Keys for scripts" : "No keys for scripts",
    `${l.historyDays} days of activity history`,
  ];
}

function PlanPage() {
  const { data: usage } = useSuspenseQuery(planUsageQuery);
  if (!usage) return <PageHeader eyebrow="Account" title="Plan" description="We couldn't load your plan. Reload the page to try again." />;
  const current: PlanId = isPlanId(usage.plan) ? usage.plan : "free";
  const voiceUsed = Math.ceil(usage.voice_seconds_used / 60);

  return (
    <>
      <PageHeader
        eyebrow="Account"
        title={usage.is_admin ? "Plan · site admin" : `Plan · ${PLAN_NAMES[current]}`}
        description={usage.is_admin ? "As the site admin your Hub has no limits. Customers see their own plan and usage here." : "What your plan includes and how much of it you've used this month."}
      />
      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <Meter label="Active agents" used={usage.active_agents} max={usage.max_agents} to="/agents" />
        <Meter label="Connected services" used={usage.servers} max={usage.max_servers} to="/remote-servers" />
        <Meter label="Voice this month" used={voiceUsed} max={usage.voice_minutes} unit="min" />
      </div>
      <Section title="Plans">
        <div className="grid gap-3 md:grid-cols-3">
          {PLAN_IDS.map((id) => {
            const mine = !usage.is_admin && id === current;
            return (
              <div key={id} className={cn("rounded-lg border p-4", mine && "border-primary")}>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-semibold">{PLAN_NAMES[id]}</h3>
                  {mine && <Badge>Your plan</Badge>}
                </div>
                <p className="mt-1 text-sm text-muted-foreground"><span className="text-xl font-semibold text-foreground">{PLAN_PRICES[id]}</span>{id === "free" ? "" : " / month"}</p>
                <ul className="mt-3 space-y-1.5 text-sm">
                  {features(id).map((f) => (
                    <li key={f} className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-2">
                      <Check className="mt-0.5 size-4 text-primary" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
        {!usage.is_admin && (
          <p className="mt-4 text-sm text-muted-foreground">
            Online payment isn't open yet. To change your plan, reply to your invitation and we'll switch it for you.
          </p>
        )}
      </Section>
    </>
  );
}
