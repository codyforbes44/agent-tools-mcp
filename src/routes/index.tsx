import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { BRAND, BRAND_DESCRIPTION, BRAND_TAGLINE, SITE_URL } from "@/lib/brand";
import type { PlanValue } from "@/lib/waitlist-rules";
import shareImage from "@/assets/wardcove-share-image.png.asset.json";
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
      { property: "og:image", content: `${SITE_URL}${shareImage.url}` },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { name: "twitter:image", content: `${SITE_URL}${shareImage.url}` },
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
const cta = "inline-flex h-11 items-center justify-center rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

function HomePage() {
  const [plan, setPlan] = useState<PlanValue>("undecided");

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur-md">
        <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-4 py-3 sm:px-6">
          <a href="#top" className="flex min-w-0 items-center gap-2.5 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
            <WardcoveMark className="size-8" />
            <span className="truncate text-lg font-semibold tracking-tight">{BRAND}</span>
          </a>
          <nav aria-label="Main" className="flex shrink-0 items-center gap-4 sm:gap-6">
            <a href="#features" className={`${linkClass} hidden md:inline`}>Features</a>
            <a href="#integrations" className={`${linkClass} hidden md:inline`}>Works with</a>
            <a href="#pricing" className={`${linkClass} hidden md:inline`}>Pricing</a>
            <a href="#questions" className={`${linkClass} hidden md:inline`}>Questions</a>
            <Link to="/dashboard" className={linkClass}>Sign in</Link>
            <a href="#waitlist" className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
              <span className="sm:hidden">Join</span>
              <span className="hidden sm:inline">Join the waitlist</span>
            </a>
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
              <p className="mt-4 text-sm text-muted-foreground">Opening soon. No payment needed to join.</p>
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
            <a href="#pricing" className={linkClass}>Pricing</a>
            <a href="#questions" className={linkClass}>Questions</a>
            <Link to="/dashboard" className={linkClass}>Sign in</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
