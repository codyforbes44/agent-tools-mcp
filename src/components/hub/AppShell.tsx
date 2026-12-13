import type { ReactNode } from "react";
import { Activity, Bot, Cpu, Users, Gauge, FileStack, KeyRound, KeySquare, LayoutDashboard, Gamepad2, HeartHandshake, MessagesSquare, Network, Plug, Zap } from "lucide-react";
import { HubShell } from "./HubShell";

const A = "Agents and access";
const C = "Companions and services";
const Y = "Account";
const S = "Site admin";
const NAV = [
  { to: "/dashboard", label: "Overview", icon: LayoutDashboard, group: A },
  { to: "/agents", label: "Agents", icon: Bot, group: A },
  { to: "/files", label: "Files", icon: FileStack, group: A },
  { to: "/secrets", label: "Secrets", icon: KeyRound, group: A },
  { to: "/activity", label: "Activity", icon: Activity, group: A },
  { to: "/connect", label: "Connect", icon: Plug, group: A },
  { to: "/companions", label: "Companions", icon: HeartHandshake, group: C },
  { to: "/conversations", label: "Conversations", icon: MessagesSquare, group: C },
  { to: "/remote-servers", label: "Remote servers", icon: Network, group: C },
  { to: "/zapier", label: "Zapier", icon: Zap, group: C },
  { to: "/local-models", label: "Local models", icon: Cpu, group: C },
  { to: "/plan", label: "Plan", icon: Gauge, group: Y },
  { to: "/api-keys", label: "API keys", icon: KeySquare, group: Y },
  { to: "/waitlist", label: "Waitlist", icon: Users, group: S, admin: true },
  { to: "/game", label: "Island game", icon: Gamepad2, group: S, admin: true },
] as const satisfies readonly { to: string; label: string; icon: typeof Bot; group: string; admin?: boolean }[];
const PRIMARY = ["/dashboard", "/files", "/agents", "/activity"] as const;

export function AppShell({ email, offline = false, admin = false, children }: { email: string; offline?: boolean; admin?: boolean; children: ReactNode }) {
  // Operator-only pages are hidden from customers; their data is also refused by the database.
  const nav = NAV.filter((n) => admin || !("admin" in n && n.admin));
  return (
    <HubShell offline={offline} email={email} role={admin ? "admin" : "owner"} title="Wardcove" nav={nav} primary={PRIMARY}>
      {children}
    </HubShell>
  );
}

export function PageHeader({ eyebrow, title, description, actions }: { eyebrow: string; title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-8 grid grid-cols-1 gap-4 sm:flex sm:items-end sm:justify-between">
      <div className="min-w-0">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-primary">{eyebrow}</p>
        <h1 className="mt-1.5 text-2xl font-semibold tracking-tight md:text-3xl">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, body, action }: { icon: typeof Bot; title: string; body: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed px-6 py-16 text-center">
      <div className="mb-4 flex size-11 items-center justify-center rounded-md border bg-card">
        <Icon className="size-5 text-muted-foreground" />
      </div>
      <h3 className="font-medium">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{body}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
