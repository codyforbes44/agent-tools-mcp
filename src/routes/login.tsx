import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { SITE_URL } from "@/lib/brand";
import { SHARE_IMAGE_META } from "@/lib/share-image";
import { WardcoveMark } from "@/components/marketing/WardcoveMark";
import { supabase } from "@/integrations/supabase/client";
import { oauthReturnPath } from "@/lib/oauth-return-path";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/login")({
  validateSearch: (s: Record<string, unknown>): { next?: string } => {
    const out: { next?: string } = {};
    if (typeof s["next"] === "string") out.next = s["next"];
    return out;
  },
  head: () => ({
    meta: [
      { title: "Sign in — Wardcove" },
      { name: "description", content: "Sign in to manage the resources your AI agents can reach." },
      { property: "og:title", content: "Sign in — Wardcove" },
      { property: "og:description", content: "Sign in to manage the resources your AI agents can reach." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: `${SITE_URL}/login` },
      { name: "twitter:card", content: "summary_large_image" },
      ...SHARE_IMAGE_META,
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const { next } = Route.useSearch();
  const target = oauthReturnPath(next ?? "/dashboard");
  const navigate = useNavigate();
  const [ownerExists, setOwnerExists] = useState<boolean | null>(null);
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    supabase.rpc("owner_exists").then(({ data }) => {
      setOwnerExists(!!data);
      if (!data) setMode("signup");
    });
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigateTo(target);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function navigateTo(path: string) {
    if (path.startsWith("/.lovable/")) window.location.href = path;
    else navigate({ to: path });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    if (mode === "signin") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setBusy(false);
      if (error) return setError(error.message);
      navigateTo(target);
    } else {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: new URL(target, window.location.origin).href },
      });
      setBusy(false);
      if (error) return setError(error.message);
      if (data.session) navigateTo(target);
      else setSent(true);
    }
  }

  return (
    <main className="bg-grid flex min-h-dvh items-center justify-center px-4 py-8">
      <div className="w-full max-w-sm">
        <Link to="/" className="mb-6 flex min-h-11 items-center gap-3 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring" aria-label="Wardcove home">
          <WardcoveMark className="size-10" />
          <div>
            <h1 className="text-lg font-semibold leading-tight">Wardcove</h1>
            <p className="font-mono text-xs text-muted-foreground">A private home for your agents</p>
          </div>
        </Link>

        <div className="rounded-lg border bg-card p-6">
          {sent ? (
            <div className="space-y-2">
              <h2 className="font-semibold">Check your email</h2>
              <p className="text-sm text-muted-foreground">
                We sent a confirmation link to {email}. Open it to finish creating your account.
              </p>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              <div>
                <h2 className="font-semibold">{mode === "signin" ? "Sign in" : "Create your account"}</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {mode === "signin"
                    ? "Welcome back."
                    : "After you sign up, your invitation code opens your own private Hub."}
                </p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" inputMode="email" autoCapitalize="none" autoCorrect="off" className="h-11 text-base sm:text-sm" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <Input id="password" type="password" className="h-11 text-base sm:text-sm" autoComplete={mode === "signin" ? "current-password" : "new-password"} required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
              </div>
              {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
              <Button type="submit" className="h-11 w-full" disabled={busy}>
                {busy && <Loader2 className="animate-spin" />}
                {mode === "signin" ? "Sign in" : "Create account"}
              </Button>
              {ownerExists !== null && mode === "signin" && (
                <button type="button" className="min-h-11 w-full rounded-md text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline" onClick={() => setMode("signup")}>
                  Have an invitation? Create an account
                </button>
              )}
              {mode === "signup" && (
                <button type="button" className="min-h-11 w-full rounded-md text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline" onClick={() => setMode("signin")}>
                  Already have an account? Sign in
                </button>
              )}
            </form>
          )}
        </div>
      </div>
    </main>
  );
}
