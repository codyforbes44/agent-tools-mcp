import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Menu } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { BRAND, BRAND_DESCRIPTION, BRAND_TAGLINE, SITE_URL } from "@/lib/brand";
import type { PlanValue } from "@/lib/waitlist-rules";
import { SHARE_IMAGE_META } from "@/lib/share-image";
import { WardcoveMark } from "@/components/marketing/WardcoveMark";
import { WaitlistForm } from "@/components/marketing/WaitlistForm";
import { Developers, ExamplePanel, Eyebrow, Features, HowItWorks, Integrations, Pricing, Problem, Promises, Questions, SectionHeading, Trust } from "@/components/marketing/sections";

const TITLE = `${BRAND} — a private home for your AI agents`;

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: BRAND_DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: BRAND_DESCRIPTION },
      { property: "og:type", content: "website" },
      { property: "og:url", content: `${SITE_URL}/` },
      { name: "twitter:card", content: "summary_large_image" },
      ...SHARE_IMAGE_META,
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/` }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          name: BRAND,
          applicationCategory: "SecurityApplication",
          operatingSystem: "Web",
          description: BRAND_DESCRIPTION,
          url: `${SITE_URL}/`,
        }),
      },
    ],
  }),
  component: HomePage,
});

const linkClass = "rounded-sm text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring";
const tap = "inline-flex min-h-11 items-center";
const SECTIONS = [
  { href: "#features", label: "Features" },
  { href: "#integrations", label: "Works with" },
  { href: "#pricing", label: "Pricing" },
  { href: "#questions", label: "Questions" },
] as const;
const cta = "inline-flex h-11 items-center justify-center rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

function HomePage() {
  const [plan, setPlan] = useState<PlanValue>("undecided");
  const [menu, setMenu] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur-md">
        <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-4 py-3 sm:px-6">
          <a href="#top" className="flex min-h-11 min-w-0 items-center gap-2.5 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
            <WardcoveMark className="size-8" />
            <span className="truncate text-lg font-semibold tracking-tight">{BRAND}</span>
          </a>
          <nav aria-label="Main" className="flex shrink-0 items-center gap-2 md:gap-6">
            {SECTIONS.map((x) => <a key={x.href} href={x.href} className={`${linkClass} hidden min-h-11 items-center md:inline-flex`}>{x.label}</a>)}
            <Link to="/dashboard" className={`${linkClass} ${tap} max-md:hidden`}>Sign in</Link>
            <a href="#waitlist" className="inline-flex h-11 items-center justify-center rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
              <span className="sm:hidden">Join</span>
              <span className="hidden sm:inline">Join the waitlist</span>
            </a>
            <Sheet open={menu} onOpenChange={setMenu}>
              <SheetTrigger className="flex size-11 items-center justify-center rounded-md border text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:hidden" aria-label="Open menu">
                <Menu className="size-5" />
              </SheetTrigger>
              <SheetContent side="right" className="w-72">
                <SheetHeader><SheetTitle>{BRAND}</SheetTitle></SheetHeader>
                <nav aria-label="Sections" className="mt-2 grid px-4">
                  {SECTIONS.map((x) => (
                    <a key={x.href} href={x.href} onClick={() => setMenu(false)} className="flex min-h-12 items-center border-b text-base">{x.label}</a>
                  ))}
                  <Link to="/dashboard" onClick={() => setMenu(false)} className="flex min-h-12 items-center text-base text-muted-foreground">Sign in</Link>
                </nav>
              </SheetContent>
            </Sheet>
          </nav>
        </div>
      </header>

      <main id="top">
        <section className="bg-grid border-b">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-center">
            <div>
              <Eyebrow>For personal agents and companions</Eyebrow>
              <h1 className="mt-3 text-4xl font-semibold tracking-tight text-balance sm:text-5xl lg:text-6xl">{BRAND_TAGLINE}</h1>
              <p className="mt-5 max-w-xl text-lg text-muted-foreground">
                Give each agent only the files, secrets and tools you choose. See everything it does. Switch it off whenever you like.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <a href="#waitlist" className={cta}>Join the waitlist</a>
                <a href="#features" className="inline-flex h-11 items-center justify-center rounded-md border px-5 text-sm font-medium transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">See what's inside</a>
              </div>
              <p className="mt-4 text-sm text-muted-foreground">Open by invitation. No payment needed to join the waitlist.</p>
            </div>
            <ExamplePanel />
          </div>
        </section>

        <Problem />
        <Promises />
        <Features />
        <HowItWorks />
        <Integrations />
        <Developers />
        <Trust />
        <Pricing onChoose={setPlan} />
        <Questions />

        <section id="waitlist" className="scroll-mt-20 border-t">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-2">
            <SectionHeading eyebrow="Waitlist" title="Be first through the door." body="Leave your email and we'll write to you when Wardcove opens. Tell us which plan fits and what you'd use it for, so we build the right things first." />
            <WaitlistForm plan={plan} onPlanChange={setPlan} />
          </div>
        </section>
      </main>

      <footer className="border-t">
        <div className="mx-auto grid max-w-6xl gap-4 px-4 py-8 text-sm text-muted-foreground sm:flex sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-2.5">
            <WardcoveMark className="size-6" />
            <span>{BRAND} · by 3bi</span>
          </div>
          <div className="flex gap-5">
            <a href="#pricing" className={`${linkClass} ${tap}`}>Pricing</a>
            <a href="#questions" className={`${linkClass} ${tap}`}>Questions</a>
            <Link to="/dashboard" className={`${linkClass} ${tap}`}>Sign in</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
