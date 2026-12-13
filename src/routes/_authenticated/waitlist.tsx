import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Download, Send, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { accountsQuery, waitlistQuery, type WaitlistSignupRow } from "@/lib/hub-queries";
import { PLAN_IDS, PLAN_NAMES, isPlanId, newInviteCode, type PlanId } from "@/lib/plan-rules";
import { PLANS, audienceLabel, planLabel, waitlistCsv } from "@/lib/waitlist-rules";
import { pageHead } from "@/lib/head";
import { PageHeader, EmptyState } from "@/components/hub/AppShell";
import { ConfirmButton, CopyButton, ListRow, LoadMore, ResponsiveDialog, Section } from "@/components/hub/blocks";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Timestamp } from "@/components/hub/Timestamp";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/waitlist")({
  head: () => pageHead("Waitlist", "People who asked to hear when Wardcove opens."),
  loader: ({ context }) => Promise.all([context.queryClient.ensureQueryData(waitlistQuery), context.queryClient.ensureQueryData(accountsQuery)]),
  component: WaitlistPage,
});

function WaitlistPage() {
  const { data: rows } = useSuspenseQuery(waitlistQuery);
  const qc = useQueryClient();
  const { data: accounts } = useSuspenseQuery(accountsQuery);
  const [shown, setShown] = useState(30);
  const [inviting, setInviting] = useState<WaitlistSignupRow | null>(null);
  const [invitePlan, setInvitePlan] = useState<PlanId>("free");
  const [link, setLink] = useState("");

  const invite = useMutation({
    mutationFn: async ({ id, plan }: { id: string; plan: PlanId }) => {
      const { code, hash } = await newInviteCode();
      const { error } = await supabase.rpc("admin_invite_signup", { _signup: id, _plan: plan, _code_hash: hash });
      if (error) throw new Error("Couldn't create the invitation. Try again.");
      return `${window.location.origin}/welcome?code=${code}`;
    },
    onSuccess: (url) => { setLink(url); void qc.invalidateQueries({ queryKey: ["waitlist"] }); },
    onError: (e: Error) => toast.error(e.message),
  });
  const setPlan = useMutation({
    mutationFn: async ({ userId, plan }: { userId: string; plan: PlanId }) => {
      const { error } = await supabase.rpc("admin_set_plan", { _user: userId, _plan: plan });
      if (error) throw new Error("Couldn't change the plan. Try again.");
    },
    onSuccess: () => { toast.success("Plan changed"); void qc.invalidateQueries({ queryKey: ["accounts"] }); },
    onError: (e: Error) => toast.error(e.message),
  });
  const customers = accounts.filter((a) => !a.is_admin);
  const people = rows.filter((r) => !r.suspected_bot);

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("waitlist_signups").delete().eq("id", id);
      if (error) throw new Error("Couldn't delete. Try again.");
    },
    onSuccess: () => { toast.success("Removed from the waitlist"); void qc.invalidateQueries({ queryKey: ["waitlist"] }); },
    onError: (e: Error) => toast.error(e.message),
  });

  function download() {
    const url = URL.createObjectURL(new Blob([`\uFEFF${waitlistCsv(people)}`], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `wardcove-waitlist-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const stats = [
    { label: "On the waitlist", value: people.length },
    ...PLANS.map((p) => ({ label: `Want ${p.name}`, value: people.filter((r) => r.plan_interest === p.value).length })),
  ];

  return (
    <>
      <PageHeader
        eyebrow="Growth"
        title="Waitlist"
        description="People who left their email on the public homepage, newest first."
        actions={<Button variant="outline" onClick={download} disabled={people.length === 0}><Download /> Download list</Button>}
      />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-lg border bg-card p-4">
            <p className="text-xs text-muted-foreground">{s.label}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">{s.value}</p>
          </div>
        ))}
      </div>
      {rows.length === 0 ? (
        <EmptyState icon={Users} title="No sign-ups yet" body="When someone joins from the homepage, they appear here." />
      ) : (
        <Section title={`${rows.length} ${rows.length === 1 ? "entry" : "entries"}`}>
          <ul className="divide-y">
            {rows.slice(0, shown).map((r) => (
              <ListRow
                key={r.id}
                actions={
                  <>
                  {!r.claimed_at && !r.suspected_bot && (
                    <Button variant="outline" size="sm" onClick={() => { setInviting(r); setInvitePlan(isPlanId(r.plan_interest) ? r.plan_interest : "free"); setLink(""); }}>
                      <Send /> {r.invited_at ? "New invite" : "Invite"}
                    </Button>
                  )}
                  <ConfirmButton
                    variant="ghost" size="icon" aria-label={`Remove ${r.email}`}
                    title="Remove this person?" body={`${r.email} will be deleted from the waitlist. This can't be undone.`} confirmLabel="Remove"
                    pending={remove.isPending && remove.variables === r.id} onConfirm={() => remove.mutate(r.id)}
                  >
                    <Trash2 />
                  </ConfirmButton>
                  </>
                }
              >
                <p className="truncate text-sm font-medium">{r.email}{r.name ? <span className="font-normal text-muted-foreground"> · {r.name}</span> : null}</p>
                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                  <Badge variant="secondary">{planLabel(r.plan_interest)}</Badge>
                  <Badge variant="outline">{audienceLabel(r.audience)}</Badge>
                  {r.suspected_bot && <Badge variant="destructive">Likely automated</Badge>}
                  {r.claimed_at ? <Badge>Has a Hub</Badge> : r.invited_at ? <Badge variant="outline">Invited · {isPlanId(r.invited_plan) ? PLAN_NAMES[r.invited_plan] : "Free"}</Badge> : null}
                  <Timestamp iso={r.created_at} />
                </div>
                {r.note && <p className="mt-1.5 text-sm text-muted-foreground break-words whitespace-pre-wrap">{r.note}</p>}
              </ListRow>
            ))}
          </ul>
          <LoadMore shown={Math.min(shown, rows.length)} total={rows.length} onMore={() => setShown((n) => n + 30)} />
        </Section>
      )}

      <Section title={`Customers · ${customers.length}`} className="mt-6">
        {customers.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nobody has opened a Hub yet. Invite someone from the list above and send them the link.</p>
        ) : (
          <ul className="divide-y">
            {customers.map((c) => (
              <ListRow
                key={c.user_id}
                actions={
                  <Select value={c.plan} onValueChange={(v) => { if (isPlanId(v) && v !== c.plan) setPlan.mutate({ userId: c.user_id, plan: v }); }}>
                    <SelectTrigger className="h-9 w-28" aria-label={`Plan for ${c.email}`}><SelectValue /></SelectTrigger>
                    <SelectContent>{PLAN_IDS.map((id) => <SelectItem key={id} value={id}>{PLAN_NAMES[id]}</SelectItem>)}</SelectContent>
                  </Select>
                }
              >
                <p className="truncate text-sm font-medium">{c.email}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{c.active_agents} active {c.active_agents === 1 ? "agent" : "agents"} · joined <Timestamp iso={c.created_at} /></p>
              </ListRow>
            ))}
          </ul>
        )}
      </Section>

      <ResponsiveDialog
        open={inviting !== null}
        onOpenChange={(o) => { if (!o) { setInviting(null); setLink(""); } }}
        title={link ? "Invitation ready" : "Invite to open a Hub"}
        description={link ? "Send this link yourself. It works once and is shown only now." : inviting?.email ?? ""}
      >
        {link ? (
          <div className="space-y-3">
            <p className="break-all rounded-md border bg-muted p-3 font-mono text-xs">{link}</p>
            <CopyButton text={link} label="Copy link" />
          </div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <p className="text-sm font-medium">Plan they start on</p>
              <Select value={invitePlan} onValueChange={(v) => { if (isPlanId(v)) setInvitePlan(v); }}>
                <SelectTrigger className="h-10" aria-label="Plan they start on"><SelectValue /></SelectTrigger>
                <SelectContent>{PLAN_IDS.map((id) => <SelectItem key={id} value={id}>{PLAN_NAMES[id]}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <p className="text-xs text-muted-foreground">Payments aren't connected, so the plan you pick is free of charge until they are.</p>
            <Button disabled={invite.isPending || !inviting} onClick={() => { if (inviting) invite.mutate({ id: inviting.id, plan: invitePlan }); }}>
              <Send /> Create invitation link
            </Button>
          </div>
        )}
      </ResponsiveDialog>
    </>
  );
}
