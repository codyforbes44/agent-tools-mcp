import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, Loader2 } from "lucide-react";
import { joinWaitlist } from "@/lib/waitlist.functions";
import { AUDIENCES, PLANS, waitlistInput, type AudienceValue, type PlanValue } from "@/lib/waitlist-rules";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const PLAN_CHOICES: { value: PlanValue; label: string }[] = [
  ...PLANS.map((p) => ({ value: p.value as PlanValue, label: p.name })),
  { value: "undecided", label: "Not sure yet" },
];

export function WaitlistForm({ plan, onPlanChange }: { plan: PlanValue; onPlanChange: (p: PlanValue) => void }) {
  const join = useServerFn(joinWaitlist);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [audience, setAudience] = useState<AudienceValue>("personal");
  const [note, setNote] = useState("");
  const [trap, setTrap] = useState("");
  const [problem, setProblem] = useState("");
  const [done, setDone] = useState(false);

  const send = useMutation({
    mutationFn: join,
    onSuccess: (r) => {
      if (r.ok) setDone(true);
      else setProblem("We couldn't save that just now. Please try again.");
    },
    onError: () => setProblem("We couldn't save that just now. Please try again."),
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    if (send.isPending) return;
    const parsed = waitlistInput.safeParse({ email, name, audience, plan, note, trap });
    if (!parsed.success) {
      setProblem(parsed.error.issues[0]?.message ?? "Check the form and try again.");
      return;
    }
    setProblem("");
    send.mutate({ data: parsed.data });
  }

  if (done) {
    return (
      <div role="status" className="flex flex-col items-center gap-3 rounded-lg border border-primary/40 bg-card p-8 text-center">
        <CheckCircle2 className="size-8 text-primary" />
        <h3 className="text-lg font-semibold">You're on the list</h3>
        <p className="max-w-sm text-sm text-muted-foreground">We saved {email.trim().toLowerCase()} and will write to you when Wardcove opens.</p>
      </div>
    );
  }

  const choice = (active: boolean) =>
    cn(
      "inline-flex min-h-11 items-center justify-center rounded-md border px-3 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
      active ? "border-primary bg-primary/10 text-foreground" : "border-border text-muted-foreground hover:text-foreground",
    );

  return (
    <form onSubmit={submit} noValidate className="space-y-5 rounded-lg border bg-card p-5 sm:p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="wl-email">Email</Label>
          <Input id="wl-email" className="h-11 text-base sm:text-sm" type="email" autoComplete="email" inputMode="email" required maxLength={255} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="wl-name">Name <span className="text-muted-foreground">(optional)</span></Label>
          <Input id="wl-name" className="h-11 text-base sm:text-sm" autoComplete="name" maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
        </div>
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">I'm using it for</legend>
        <div className="flex flex-wrap gap-2">
          {AUDIENCES.map((a) => (
            <button key={a.value} type="button" aria-pressed={audience === a.value} className={choice(audience === a.value)} onClick={() => setAudience(a.value)}>
              {a.label}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Plan I'm interested in</legend>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          {PLAN_CHOICES.map((p) => (
            <button key={p.value} type="button" aria-pressed={plan === p.value} className={choice(plan === p.value)} onClick={() => onPlanChange(p.value)}>
              {p.label}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="space-y-1.5">
        <Label htmlFor="wl-note">Anything you'd like us to know <span className="text-muted-foreground">(optional)</span></Label>
        <Textarea id="wl-note" className="text-base sm:text-sm" rows={3} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Which agents or companions do you run today?" />
      </div>

      <div className="absolute -left-[9999px] size-px overflow-hidden" aria-hidden="true">
        <label htmlFor="wl-company">Company</label>
        <input id="wl-company" tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} />
      </div>

      {problem && <p role="alert" className="text-sm text-destructive">{problem}</p>}

      <Button type="submit" size="lg" className="h-11 w-full sm:w-auto" disabled={send.isPending}>
        {send.isPending && <Loader2 className="animate-spin" />}
        Join the waitlist
      </Button>
      <p className="text-xs text-muted-foreground">We only use your email to send your invitation and tell you when Wardcove opens.</p>
    </form>
  );
}
