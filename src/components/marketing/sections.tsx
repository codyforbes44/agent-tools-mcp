import type { ReactNode } from "react";
import {
  Activity, Bot, Check, MessagesSquare, Sparkles, UserCheck, Cpu, Eye, FileStack, KeyRound, KeySquare, Lock, Mic, Network, Plug, ShieldCheck, SlidersHorizontal,
} from "lucide-react";
import { PLANS, type PlanValue } from "@/lib/waitlist-rules";
import { PlanFeatureList } from "@/components/hub/PlanFeatureList";
import { cn } from "@/lib/utils";

export function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-primary">{children}</p>;
}

export function SectionHeading({ eyebrow, title, body }: { eyebrow: string; title: string; body?: string }) {
  return (
    <div className="max-w-2xl">
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2 className="mt-2 text-2xl font-semibold tracking-tight text-balance sm:text-3xl">{title}</h2>
      {body && <p className="mt-3 text-muted-foreground">{body}</p>}
    </div>
  );
}

const SAMPLE_AGENTS = [
  { name: "Atlas", role: "Research assistant", files: "Read only", secrets: 1, tone: "bg-primary" },
  { name: "Juniper", role: "Inbox helper", files: "Own folder", secrets: 2, tone: "bg-chart-2" },
  { name: "Rook", role: "Coding agent", files: "No access", secrets: 0, tone: "bg-chart-3" },
] as const;

const SAMPLE_ACTIVITY = [
  { who: "Atlas", what: "read trip-notes.md", ok: true },
  { who: "Juniper", what: "used the calendar key", ok: true },
  { who: "Rook", what: "asked for the payment key", ok: false },
] as const;

/** Illustration built from made-up data; never shows the owner's real agents. */
export function ExamplePanel() {
  return (
    <figure className="rounded-xl border bg-card shadow-glow">
      <div className="flex items-center justify-between border-b px-4 py-2.5">
        <span className="font-mono text-xs text-muted-foreground">Your agents</span>
        <span className="rounded-sm border px-1.5 py-0.5 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">Example</span>
      </div>
      <ul className="divide-y">
        {SAMPLE_AGENTS.map((a) => (
          <li key={a.name} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 px-4 py-3">
            <span className={cn("flex size-9 items-center justify-center rounded-full font-semibold text-primary-foreground", a.tone)}>{a.name[0]}</span>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{a.name} <span className="font-normal text-muted-foreground">· {a.role}</span></p>
              <div className="mt-1 flex flex-wrap gap-1.5 text-[11px]">
                <span className="rounded-sm bg-muted px-1.5 py-0.5 text-muted-foreground">Files: {a.files}</span>
                <span className="rounded-sm bg-muted px-1.5 py-0.5 text-muted-foreground">Secrets: {a.secrets}</span>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <div className="border-t px-4 py-3">
        <p className="mb-2 font-mono text-xs text-muted-foreground">Latest activity</p>
        <ul className="space-y-1.5 text-sm">
          {SAMPLE_ACTIVITY.map((e) => (
            <li key={e.what} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2">
              <span className={cn("size-1.5 rounded-full", e.ok ? "bg-primary" : "bg-destructive")} />
              <span className="truncate"><span className="font-medium">{e.who}</span> <span className="text-muted-foreground">{e.what}</span></span>
              <span className={cn("font-mono text-[11px]", e.ok ? "text-muted-foreground" : "text-destructive")}>{e.ok ? "allowed" : "refused"}</span>
            </li>
          ))}
        </ul>
      </div>
      <figcaption className="sr-only">Example of the Wardcove agents list and activity record, using made-up agents.</figcaption>
    </figure>
  );
}

const PROBLEMS = [
  { title: "Keys pasted into chats", body: "Passwords and keys end up copied into conversations and settings files, where you can't take them back." },
  { title: "Agents that reach everything", body: "Most assistants get all of your files or none. There is rarely a middle setting." },
  { title: "No record afterwards", body: "When something goes wrong, you can't see which agent did what, or when." },
];

export function Problem() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
      <SectionHeading eyebrow="The problem" title="Your agents are useful because they can reach your things. That's also the risk." />
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {PROBLEMS.map((p) => (
          <div key={p.title} className="rounded-lg border border-dashed p-5">
            <h3 className="font-medium">{p.title}</h3>
            <p className="mt-2 text-sm text-muted-foreground">{p.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

const PROMISES = [
  { icon: SlidersHorizontal, title: "Each agent gets only what you grant", body: "New agents start with no access to your files. You choose the folders, secrets and tools, one agent at a time." },
  { icon: Eye, title: "Every action is recorded", body: "Each file read, secret request and tool call is written down with the agent's name, including the ones that were refused." },
  { icon: Lock, title: "Secrets stay locked away", body: "Secrets are encrypted before they are stored, and an agent can only read the ones you granted to it." },
];

export function Promises() {
  return (
    <section className="border-y bg-card/40">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-16 sm:px-6 md:grid-cols-3">
        {PROMISES.map((p) => (
          <div key={p.title}>
            <span className="flex size-10 items-center justify-center rounded-md border bg-card"><p.icon className="size-5 text-primary" /></span>
            <h3 className="mt-4 text-lg font-semibold">{p.title}</h3>
            <p className="mt-2 text-sm text-muted-foreground">{p.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

const FEATURES = [
  { icon: FileStack, title: "Files per agent", body: "Each agent has its own folder. Share a single file with another agent when you want to." },
  { icon: KeyRound, title: "Secret vault", body: "Keep keys and passwords in one place and grant them agent by agent." },
  { icon: Bot, title: "Agent profiles", body: "See what each agent can reach, when it was last active, and switch it off at any time." },
  { icon: Activity, title: "Activity record", body: "A searchable history of what every agent did and what was refused." },
  { icon: MessagesSquare, title: "Approval inbox", body: "Messages from connected services wait for your approval before any agent can read them." },
  { icon: Mic, title: "Voice and chat console", body: "Talk or type with an agent and watch the tools it uses as it works." },
  { icon: Network, title: "Connected services", body: "Link outside services once and decide which agent may use which action." },
  { icon: Cpu, title: "Models on your own PC", body: "Chat with models installed on your computer. Those conversations never leave it." },
];

export function Features() {
  return (
    <section id="features" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6 sm:py-20">
      <SectionHeading eyebrow="What's inside" title="Everything your agents need, behind one door you control." />
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURES.map((f) => (
          <div key={f.title} className="rounded-lg border bg-card p-5">
            <f.icon className="size-5 text-primary" />
            <h3 className="mt-3 font-medium">{f.title}</h3>
            <p className="mt-1.5 text-sm text-muted-foreground">{f.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

const STEPS = [
  { title: "Add an agent", body: "Connect an assistant you already use. It appears in Wardcove with no access to anything." },
  { title: "Choose what it can use", body: "Grant folders, secrets and tools. Change your mind whenever you like." },
  { title: "Watch what it does", body: "Follow the activity record live, and switch an agent off if something looks wrong." },
];

export function HowItWorks() {
  return (
    <section className="border-y bg-card/40">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <SectionHeading eyebrow="How it works" title="Three steps, no manual to read." />
        <ol className="mt-8 grid gap-6 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="grid grid-cols-[auto_minmax(0,1fr)] gap-4">
              <span className="flex size-9 items-center justify-center rounded-full border border-primary/50 font-mono text-sm text-primary">{i + 1}</span>
              <div>
                <h3 className="font-medium">{s.title}</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

const INTEGRATIONS = [
  { icon: Bot, name: "Claude Duo", how: "Signs in by itself", proof: "Connected on its own and read only the files and instructions it was allowed to see." },
  { icon: Sparkles, name: "Grok Bot", how: "Signs in by itself", proof: "Connected on its own, then answered typed chat and a voice call from inside the Hub." },
  { icon: UserCheck, name: "Meta Muse", how: "Signs in with its own account", proof: "Three assistants, each with its own sign-in, its own folder and its own record of activity." },
  { icon: MessagesSquare, name: "Animates.AI", how: "Reached through Wardcove", proof: "Connected AI agents answer questions through the Hub, and their messages wait for your approval." },
];

export function Integrations() {
  return (
    <section id="integrations" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6 sm:py-20">
      <SectionHeading eyebrow="Works with" title="Already working with the assistants people use." body="These four are connected and in use in a working Wardcove Hub today." />
      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {INTEGRATIONS.map((i) => (
          <li key={i.name} className="rounded-lg border bg-card p-5">
            <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
              <span className="flex size-9 items-center justify-center rounded-md border border-primary/40 text-primary">
                <i.icon className="size-4" aria-hidden="true" />
              </span>
              <h3 className="truncate font-semibold">{i.name}</h3>
            </div>
            <p className="mt-4 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[11px] text-muted-foreground">
              <Check className="size-3 text-primary" aria-hidden="true" />
              {i.how}
            </p>
            <p className="mt-3 text-sm text-muted-foreground">{i.proof}</p>
          </li>
        ))}
      </ul>
      <p className="mt-6 text-sm">Tested in a working Wardcove Hub. Any assistant that speaks the Model Context Protocol can connect the same way.</p>
      <p className="mt-2 text-xs text-muted-foreground">Product names belong to their owners. Wardcove is not affiliated with or endorsed by them.</p>
    </section>
  );
}

const DEV_POINTS = [
  { icon: Plug, text: "One address to connect any assistant that speaks MCP." },
  { icon: KeySquare, text: "Keys for scripts and automations that can't sign in (Pro plan)." },
  { icon: SlidersHorizontal, text: "Permissions per agent and per tool, including read-only." },
  { icon: Activity, text: "Full call history, with refusals and failed connections." },
];

export function Developers() {
  return (
    <section className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-2 lg:items-center">
      <div>
        <SectionHeading eyebrow="For developers" title="Give the agents you build a safe place to keep their things." body="Wardcove speaks the Model Context Protocol, so the agents you write connect the same way your personal assistants do." />
        <ul className="mt-6 space-y-3">
          {DEV_POINTS.map((d) => (
            <li key={d.text} className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 text-sm">
              <d.icon className="mt-0.5 size-4 text-primary" />
              <span>{d.text}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="overflow-x-auto rounded-lg border bg-card p-4 font-mono text-xs leading-relaxed text-muted-foreground" aria-label="Example of an agent's calls">
        <p><span className="text-primary">whoami</span> → Rook · files: none · secrets: 0</p>
        <p className="mt-2"><span className="text-primary">list_files</span> → refused: no file access</p>
        <p className="mt-2"><span className="text-primary">get_secret</span> DEPLOY_KEY → refused: not granted</p>
        <p className="mt-4 text-foreground"># you grant read access</p>
        <p className="mt-2"><span className="text-primary">list_files</span> → 3 files</p>
        <p className="mt-2"><span className="text-primary">read_file</span> notes.md → ok · logged</p>
      </div>
    </section>
  );
}

const TRUST = [
  "Secrets are encrypted before they are stored.",
  "A new agent starts with no access to your files.",
  "You can switch any agent off at any time.",
  "Messages arriving from outside services are held until you approve them.",
  "Chats with models on your own PC are not sent to Wardcove.",
  "Agents never see the sign-in details of the services you connect.",
];

export function Trust() {
  return (
    <section className="border-y bg-card/40">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <SectionHeading eyebrow="Built to be trusted" title="What Wardcove does to keep you in charge." />
        <ul className="mt-8 grid gap-3 sm:grid-cols-2">
          {TRUST.map((t) => (
            <li key={t} className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 rounded-lg border bg-card p-4 text-sm">
              <ShieldCheck className="mt-0.5 size-4 text-primary" />
              <span>{t}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Pricing({ onChoose }: { onChoose: (plan: PlanValue) => void }) {
  return (
    <section id="pricing" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6 sm:py-20">
      <SectionHeading eyebrow="Pricing" title="Simple plans, priced by how many agents you run." body="Planned pricing. It may change before Wardcove opens; people on the waitlist hear first." />
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {PLANS.map((p) => {
          const featured = p.value === "personal";
          return (
            <div key={p.value} className={cn("flex flex-col rounded-lg border bg-card p-6", featured && "border-primary shadow-glow")}>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-lg font-semibold">{p.name}</h3>
                {featured && <span className="rounded-sm bg-primary px-2 py-0.5 text-[11px] font-medium text-primary-foreground">Most people</span>}
              </div>
              <p className="mt-3"><span className="text-4xl font-semibold tracking-tight">{p.price}</span><span className="text-sm text-muted-foreground">{p.per}</span></p>
              <p className="mt-2 text-sm text-muted-foreground">{p.blurb}</p>
              <PlanFeatureList plan={p.value} publicView className="mt-5 flex-1" />
              <a
                href="#waitlist"
                onClick={() => onChoose(p.value)}
                className={cn(
                  "mt-6 inline-flex h-11 items-center justify-center rounded-md px-4 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  featured ? "bg-primary text-primary-foreground hover:bg-primary/90" : "border hover:bg-accent",
                )}
              >
                Join the waitlist for {p.name}
              </a>
            </div>
          );
        })}
      </div>
      <p className="mt-4 text-xs text-muted-foreground">Chat models use your own keys on every plan. Voice minutes on Personal and Pro are included, up to the monthly amount shown.</p>
    </section>
  );
}

const QUESTIONS = [
  { q: "Can I use Wardcove today?", a: "By invitation for now. We are letting people in a few at a time; join the waitlist and we'll send your invitation when there is room." },
  { q: "Which assistants does it work with?", a: "It is already in use with Claude Duo, Grok Bot, Meta Muse and Animates.AI. Any other assistant or tool that can connect to a Model Context Protocol (MCP) server works the same way, as do scripts and automations using a key." },
  { q: "Can an agent see all my secrets?", a: "No. An agent can only read the secrets you granted to that agent. Everything else is refused, and the attempt is recorded." },
  { q: "Do I need my own model keys?", a: "For chat, yes: you bring the keys for the models you use and store them in the vault. Voice calls on Personal and Pro need no key and are included up to the plan's monthly minutes. Models installed on your own PC need no key." },
  { q: "Will the prices change?", a: "They might. The prices shown are what we plan to charge; people on the waitlist are told first if that changes." },
  { q: "What do you do with my email?", a: "We use it only to send your invitation and tell you when Wardcove opens." },
];

export function Questions() {
  return (
    <section id="questions" className="border-t bg-card/40">
      <div className="mx-auto max-w-3xl scroll-mt-20 px-4 py-16 sm:px-6 sm:py-20">
        <SectionHeading eyebrow="Questions" title="Good things to ask first." />
        <div className="mt-8 divide-y rounded-lg border bg-card">
          {QUESTIONS.map((item) => (
            <details key={item.q} className="group px-5">
              <summary className="flex min-h-14 cursor-pointer list-none items-center py-3 font-medium marker:hidden group-open:text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
                <span className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                  {item.q}
                  <span className="flex size-7 items-center justify-center rounded-full border font-mono text-primary transition-transform group-open:rotate-45 group-open:border-primary" aria-hidden="true">+</span>
                </span>
              </summary>
              <p className="pb-5 text-sm text-muted-foreground">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
