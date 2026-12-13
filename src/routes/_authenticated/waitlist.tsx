import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Download, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { waitlistQuery } from "@/lib/hub-queries";
import { PLANS, audienceLabel, planLabel, waitlistCsv } from "@/lib/waitlist-rules";
import { pageHead } from "@/lib/head";
import { PageHeader, EmptyState } from "@/components/hub/AppShell";
import { ConfirmButton, ListRow, LoadMore, Section } from "@/components/hub/blocks";
import { Timestamp } from "@/components/hub/Timestamp";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/waitlist")({
  head: () => pageHead("Waitlist", "People who asked to hear when Wardcove opens."),
  loader: ({ context }) => context.queryClient.ensureQueryData(waitlistQuery),
  component: WaitlistPage,
});

function WaitlistPage() {
  const { data: rows } = useSuspenseQuery(waitlistQuery);
  const qc = useQueryClient();
  const [shown, setShown] = useState(30);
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
                  <ConfirmButton
                    variant="ghost" size="icon" aria-label={`Remove ${r.email}`}
                    title="Remove this person?" body={`${r.email} will be deleted from the waitlist. This can't be undone.`} confirmLabel="Remove"
                    pending={remove.isPending && remove.variables === r.id} onConfirm={() => remove.mutate(r.id)}
                  >
                    <Trash2 />
                  </ConfirmButton>
                }
              >
                <p className="truncate text-sm font-medium">{r.email}{r.name ? <span className="font-normal text-muted-foreground"> · {r.name}</span> : null}</p>
                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                  <Badge variant="secondary">{planLabel(r.plan_interest)}</Badge>
                  <Badge variant="outline">{audienceLabel(r.audience)}</Badge>
                  {r.suspected_bot && <Badge variant="destructive">Likely automated</Badge>}
                  <Timestamp iso={r.created_at} />
                </div>
                {r.note && <p className="mt-1.5 text-sm text-muted-foreground break-words whitespace-pre-wrap">{r.note}</p>}
              </ListRow>
            ))}
          </ul>
          <LoadMore shown={Math.min(shown, rows.length)} total={rows.length} onMore={() => setShown((n) => n + 30)} />
        </Section>
      )}
    </>
  );
}
