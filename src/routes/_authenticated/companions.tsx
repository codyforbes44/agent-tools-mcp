import { SITE_URL } from "@/lib/brand";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Check, HeartHandshake, Inbox, Settings2, ShieldAlert, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { agentsQuery, companionMessagesQuery, remoteServersQuery } from "@/lib/hub-queries";
import { COMPANION_STATE_LABEL, companionState, inboxAddress, inboxSummary, isCompanion, pendingQueue } from "@/lib/companion-rules";
import { EXTERNAL_CONTENT_NOTE } from "@/lib/remote-content";
import { pageHead } from "@/lib/head";
import { PageHeader, EmptyState } from "@/components/hub/AppShell";
import { ConfirmButton, CopyButton, LoadMore, Section } from "@/components/hub/blocks";
import { Timestamp } from "@/components/hub/Timestamp";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/companions")({
  head: () => pageHead("Companions", "Your Life Companions, their inboxes and the messages waiting for your approval."),
  validateSearch: z.object({ companion: z.string().optional() }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(remoteServersQuery),
      context.queryClient.ensureQueryData(companionMessagesQuery),
      context.queryClient.ensureQueryData(agentsQuery),
    ]),
  component: CompanionsPage,
});

const STATE_DOT = { ready: "bg-primary", off: "bg-muted-foreground/50", "sign-in": "bg-amber-500", problem: "bg-destructive" } as const;

function CompanionsPage() {
  const { data: servers } = useSuspenseQuery(remoteServersQuery);
  const { data: messages } = useSuspenseQuery(companionMessagesQuery);
  const { data: agents } = useSuspenseQuery(agentsQuery);
  const { companion: only } = Route.useSearch();
  const qc = useQueryClient();
  const [shown, setShown] = useState(20);
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());

  const companions = servers.filter(isCompanion);
  const ids = companions.map((c) => c.id);
  const nameOf = new Map(companions.map((c) => [c.id, c.name]));
  const allWaiting = pendingQueue(messages, ids);
  const queue = pendingQueue(messages, ids, only);
  const filtered = only && ids.includes(only) ? nameOf.get(only) : undefined;
  // Shown addresses always use the live site; a preview address can't be reached from outside.
  const origin = SITE_URL;
  const refresh = () => qc.invalidateQueries({ queryKey: ["remote-instructions"] });

  const approve = useMutation({
    mutationFn: async (messageIds: string[]) => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) throw new Error("Sign in again to approve messages.");
      const { error } = await supabase.from("remote_instructions")
        .update({ approved_at: new Date().toISOString(), approved_by: u.user.id })
        .in("id", messageIds).is("approved_at", null);
      if (error) throw new Error("Couldn't approve. Try again.");
      return messageIds.length;
    },
    onSuccess: (n) => { toast.success(n === 1 ? "Approved" : `Approved ${n} messages`); void refresh(); },
    onError: (e: Error) => toast.error(e.message),
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("remote_instructions").delete().eq("id", id);
      if (error) throw new Error("Couldn't delete. Try again.");
    },
    onSuccess: () => { toast.success("Deleted"); void refresh(); },
    onError: (e: Error) => toast.error(e.message),
  });

  const stats = [
    { label: "Companions", value: companions.length, sub: `${companions.filter((c) => companionState(c) === "ready").length} connected` },
    { label: "Inboxes", value: companions.filter((c) => c.inbox_enabled).length, sub: "receiving" },
    { label: "Waiting", value: allWaiting.length, sub: "to approve" },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Life Companions"
        title="Companions"
        description="Your companions, the inbox each one sends to, and the messages held until you approve them."
        actions={<Button asChild variant="outline" size="sm"><Link to="/remote-servers"><Settings2 /> Remote servers</Link></Button>}
      />

      {companions.length === 0 ? (
        <EmptyState
          icon={HeartHandshake}
          title="No companions yet"
          body="A companion appears here once its remote server is connected and offers both ask and say."
          action={<Button asChild size="sm"><Link to="/remote-servers">Add a remote server</Link></Button>}
        />
      ) : (
        <>
          <dl className="grid grid-cols-3 gap-3">
            {stats.map((s) => (
              <div key={s.label} className="rounded-lg border bg-card p-3 sm:p-4">
                <dt className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">{s.label}</dt>
                <dd className="mt-1.5 font-mono text-2xl font-semibold tabular-nums sm:text-3xl">{s.value}</dd>
                <dd className="mt-1 text-xs text-muted-foreground">{s.sub}</dd>
              </div>
            ))}
          </dl>

          <h2 className="mb-3 mt-8 text-sm font-semibold">Companions and inboxes</h2>
          <ul className="grid gap-3 md:grid-cols-2">
            {companions.map((c) => {
              const state = companionState(c);
              const box = inboxSummary(messages, c.id);
              const readers = c.agent_remote_grants.filter((g) => g.allow_instructions)
                .map((g) => agents.find((a) => a.id === g.agent_id)?.name).filter((n): n is string => !!n);
              return (
                <li key={c.id} className={cn("rounded-lg border bg-card p-4", only === c.id && "border-primary/60")}>
                  <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
                    <span aria-hidden className="flex size-10 items-center justify-center rounded-full border bg-secondary font-semibold">{c.name.slice(0, 1).toUpperCase()}</span>
                    <div className="min-w-0">
                      <h3 className="truncate font-medium">{c.name}</h3>
                      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <span aria-hidden className={cn("size-1.5 shrink-0 rounded-full", STATE_DOT[state])} />
                        <span className="truncate">{COMPANION_STATE_LABEL[state]}{c.oauth_account ? ` · ${c.oauth_account}` : ""}</span>
                      </p>
                    </div>
                    <Button asChild size="sm" variant="ghost">
                      <Link to="/remote-servers" search={{ server: c.id }} aria-label={`Manage ${c.name}`}><Settings2 /> Manage</Link>
                    </Button>
                  </div>

                  <div className="mt-4 space-y-2 border-t pt-3 text-xs">
                    <div className="flex items-center gap-1.5 font-medium">
                      <Inbox className="size-3.5 shrink-0" /> Inbox
                      <Badge variant={c.inbox_enabled ? "default" : "secondary"} className="ml-1">{c.inbox_enabled ? "On" : "Off"}</Badge>
                    </div>
                    {c.inbox_enabled ? (
                      <>
                        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
                          <code className="truncate rounded bg-secondary px-2 py-1.5 font-mono">{inboxAddress(origin, c.id)}</code>
                          <CopyButton text={inboxAddress(origin, c.id)} label="Copy address" />
                        </div>
                        <p className="text-muted-foreground">
                          {box.total === 0 ? "Nothing received yet." : (
                            <>{box.waiting} waiting · {box.approved} approved ({box.unread} unread by agents){box.latest && <> · last <Timestamp iso={box.latest} /></>}</>
                          )}
                        </p>
                        <p className="text-muted-foreground">
                          {readers.length ? `Agents that may read approved messages: ${readers.join(", ")}` : "No agent may read this inbox."}
                        </p>
                        {box.waiting > 0 && (
                          <Button asChild size="sm" variant="outline">
                            <Link to="/companions" search={only === c.id ? {} : { companion: c.id }}>
                              {only === c.id ? "Show every companion" : `Show ${box.waiting} waiting`}
                            </Link>
                          </Button>
                        )}
                      </>
                    ) : (
                      <p className="text-muted-foreground">Turn the inbox on under Manage to receive messages from {c.name}.</p>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>

          <Section
            className="mt-8"
            title={<>Waiting for approval{filtered ? ` · ${filtered}` : ""} <span className="font-normal text-muted-foreground">({queue.length})</span></>}
            actions={queue.length > 1 ? (
              <ConfirmButton
                size="sm" variant="outline" pending={approve.isPending}
                title={`Approve ${queue.length} messages?`}
                body="Agents allowed to read these inboxes will be able to see every message in this list."
                confirmLabel="Approve all"
                onConfirm={() => approve.mutate(queue.map((m) => m.id))}
              >
                <Check /> Approve all
              </ConfirmButton>
            ) : undefined}
          >
            <p className="mb-3 flex items-start gap-1.5 text-xs text-muted-foreground">
              <ShieldAlert className="mt-0.5 size-3.5 shrink-0" />
              <span>{EXTERNAL_CONTENT_NOTE} No agent can read a message until you approve it.</span>
            </p>
            {filtered && <p className="mb-3 text-xs"><Link to="/companions" className="text-primary">Show every companion</Link></p>}
            {queue.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">Nothing is waiting.</p>
            ) : (
              <>
                <ol className="divide-y">
                  {queue.slice(0, shown).map((m) => {
                    const long = m.text.length > 280;
                    const expanded = open.has(m.id);
                    const who = (m.server_id && nameOf.get(m.server_id)) || "Companion";
                    return (
                      <li key={m.id} className="grid gap-2 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-4">
                        <div className="min-w-0">
                          <p className="text-xs text-muted-foreground"><span className="font-medium text-foreground">{who}</span> · <Timestamp iso={m.created_at} /></p>
                          <p className={cn("mt-1 whitespace-pre-wrap break-words text-sm", long && !expanded && "line-clamp-4")}>{m.text}</p>
                          {long && (
                            <button
                              type="button" aria-expanded={expanded}
                              className="mt-1 min-h-8 text-xs text-primary"
                              onClick={() => setOpen((s) => { const n = new Set(s); if (n.has(m.id)) n.delete(m.id); else n.add(m.id); return n; })}
                            >
                              {expanded ? "Show less" : "Show all"}
                            </button>
                          )}
                        </div>
                        <div className="flex shrink-0 items-start gap-2">
                          <Button size="sm" disabled={approve.isPending} aria-label={`Approve message from ${who}`} onClick={() => approve.mutate([m.id])}><Check /> Approve</Button>
                          <ConfirmButton
                            size="sm" variant="ghost" aria-label={`Delete message from ${who}`} pending={remove.isPending && remove.variables === m.id}
                            title="Delete this message?" body="It is removed from the inbox for good. Files already saved from it are kept."
                            onConfirm={() => remove.mutate(m.id)}
                          >
                            <Trash2 />
                          </ConfirmButton>
                        </div>
                      </li>
                    );
                  })}
                </ol>
                <LoadMore shown={Math.min(shown, queue.length)} total={queue.length} onMore={() => setShown((n) => n + 20)} />
              </>
            )}
          </Section>
        </>
      )}
    </>
  );
}
