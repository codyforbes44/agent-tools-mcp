import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Eye, Lock, SlidersHorizontal } from "lucide-react";
import { BRAND, SITE_URL } from "@/lib/brand";
import type { PlanValue } from "@/lib/waitlist-rules";
import { SHARE_IMAGE_META } from "@/lib/share-image";
import { WardcoveMark } from "@/components/marketing/WardcoveMark";
import { WaitlistForm } from "@/components/marketing/WaitlistForm";
import { Eyebrow } from "@/components/marketing/sections";

const TITLE = `Join the ${BRAND} waitlist — a private home for your AI agents`;
const DESCRIPTION = `Join the ${BRAND} waitlist: give each AI agent only the files, secrets and tools you choose, and see everything it does.`;

export const Route = createFileRoute("/join")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { property: "og:url", content: `${SITE_URL}/join` },
      { name: "twitter:card", content: "summary_large_image" },
      ...SHARE_IMAGE_META,
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/join` }],
  }),
  component: JoinPage,
});

const REASONS = [
  { icon: SlidersHorizontal, title: "Each agent gets only what you grant", body: "New agents start with no access. You choose the folders, secrets and tools, one agent at a time." },
  { icon: Eye, title: "Every action is recorded", body: "Each file read, secret request and tool call is written down with the agent's name." },
  { icon: Lock, title: "Keys stay out of your chats", body: "Secrets are encrypted before they are stored, and an agent can only read the ones you granted to it." },
] as const;

const focus = "rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring";

function JoinPage() {
  const [plan, setPlan] = useState<PlanValue>("undecided");

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-4 py-3 sm:px-6">
          <Link to="/" className={`flex min-h-11 min-w-0 items-center gap-2.5 ${focus}`}>
            <WardcoveMark className="size-8" />
            <span className="truncate text-lg font-semibold tracking-tight">{BRAND}</span>
          </Link>
          <Link to="/" className={`inline-flex min-h-11 shrink-0 items-center text-sm text-muted-foreground transition-colors hover:text-foreground ${focus}`}>
            See everything inside
          </Link>
        </div>
      </header>

      <main className="bg-grid">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 sm:py-16 lg:grid-cols-2 lg:items-start lg:gap-x-14">
          <div className="lg:col-start-1 lg:row-start-1">
            <Eyebrow>Waitlist</Eyebrow>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-balance sm:text-5xl">A private home for your AI agents.</h1>
            <p className="mt-4 max-w-xl text-lg text-muted-foreground">
              Give each agent only the files, secrets and tools you choose. See everything it does. Switch it off whenever you like.
            </p>
          </div>

          <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
            <h2 className="mb-4 text-xl font-semibold tracking-tight">Be first through the door.</h2>
            <WaitlistForm plan={plan} onPlanChange={setPlan} />
          </div>

          <div className="lg:col-start-1 lg:row-start-2">
            <ul className="grid gap-5">
              {REASONS.map((r) => (
                <li key={r.title} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-md border bg-card text-primary">
                    <r.icon className="size-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-medium">{r.title}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{r.body}</p>
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-8 text-sm text-muted-foreground">Open by invitation. No payment needed to join the waitlist.</p>
          </div>
        </div>
      </main>

      <footer className="border-t">
        <div className="mx-auto flex max-w-6xl items-center gap-2.5 px-4 py-6 text-sm text-muted-foreground sm:px-6">
          <WardcoveMark className="size-6" />
          <span>{BRAND} · by 3bi</span>
        </div>
      </footer>
    </div>
  );
}
