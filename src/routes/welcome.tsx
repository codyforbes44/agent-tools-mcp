import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/head";
import { WardcoveMark } from "@/components/marketing/WardcoveMark";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/welcome")({
  ssr: false,
  validateSearch: (s: Record<string, unknown>): { code?: string } => {
    const code = s["code"];
    return typeof code === "string" && code.length <= 200 ? { code } : {};
  },
  head: () => ({ meta: [...pageHead("Open your Hub", "Use your invitation code to open your private Wardcove Hub.").meta, { name: "robots", content: "noindex" }] }),
  beforeLoad: async ({ location }) => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/login", search: { next: location.href } });
    const { data: isOwner } = await supabase.rpc("is_owner");
    if (isOwner) throw redirect({ to: "/dashboard" });
    const { data: agent } = await supabase.from("agents").select("id").eq("user_id", data.user.id).maybeSingle();
    if (agent) throw redirect({ to: "/me" });
    return { email: data.user.email ?? "" };
  },
  component: WelcomePage,
});

function WelcomePage() {
  const { email } = Route.useRouteContext();
  const { code: fromLink } = Route.useSearch();
  const navigate = useNavigate();
  const [code, setCode] = useState(fromLink ?? "");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setProblem("");
    const { error } = await supabase.rpc("create_my_hub", { _code: code.trim() });
    setBusy(false);
    if (error) {
      setProblem(/not valid/i.test(error.message) ? "That invitation code isn't valid or was already used." : "We couldn't open your Hub. Try again.");
      return;
    }
    await navigate({ to: "/dashboard" });
  }

  return (
    <main className="bg-grid flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex items-center gap-3">
          <WardcoveMark className="size-10" />
          <div className="min-w-0">
            <h1 className="text-lg font-semibold leading-tight">Open your Hub</h1>
            <p className="truncate font-mono text-xs text-muted-foreground">{email}</p>
          </div>
        </div>
        <form onSubmit={submit} className="space-y-4 rounded-lg border bg-card p-6">
          <p className="text-sm text-muted-foreground">
            Wardcove is opening by invitation. Paste the code from your invitation to create your own private Hub.
          </p>
          <div className="space-y-1.5">
            <Label htmlFor="invite">Invitation code</Label>
            <Input id="invite" className="h-11 font-mono text-base sm:text-sm" autoComplete="off" autoCapitalize="none" spellCheck={false} required maxLength={200} value={code} onChange={(e) => setCode(e.target.value)} />
          </div>
          {problem && <p role="alert" className="text-sm text-destructive">{problem}</p>}
          <Button type="submit" className="h-11 w-full" disabled={busy || code.trim().length < 20}>
            {busy && <Loader2 className="animate-spin" />}
            Open my Hub
          </Button>
          <button type="button" className="min-h-11 w-full rounded-md text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline" onClick={() => void supabase.auth.signOut().then(() => navigate({ to: "/" }))}>
            Sign out
          </button>
        </form>
      </div>
    </main>
  );
}
