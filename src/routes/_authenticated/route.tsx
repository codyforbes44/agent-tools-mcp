import { createFileRoute, Outlet, redirect, useRouter } from "@tanstack/react-router";
import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import { useEffect } from "react";
import { ShieldAlert, WifiOff } from "lucide-react";
import { OFFLINE_PAGE, forgetOwner, offlineAccess, readRememberedOwner, rememberOwner, storedSessionUserId } from "@/lib/offline-auth";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/hub/AppShell";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    const { data, error } = navigator.onLine
      ? await supabase.auth.getUser()
      : { data: { user: null }, error: null };
    if (!navigator.onLine || (error && isAuthRetryableFetchError(error))) {
      // No connection: the server check is impossible. Only the remembered owner's stored sign-in opens
      // the page frame, and only Local models (which talks to this PC alone) is shown.
      const access = offlineAccess(false, storedSessionUserId(window.localStorage), readRememberedOwner());
      if (access.ok && location.pathname !== OFFLINE_PAGE) throw redirect({ to: OFFLINE_PAGE });
      return { email: access.ok ? access.email : "", isOwner: access.ok, isAdmin: false, offline: true };
    }
    if (!data.user) throw redirect({ to: "/login", search: { next: location.href } });
    const { data: isOwner } = await supabase.rpc("is_owner");
    if (!isOwner) {
      forgetOwner();
      const { data: agent } = await supabase.from("agents").select("id").eq("user_id", data.user.id).maybeSingle();
      if (agent) throw redirect({ to: "/me" });
      // Signed in without a Hub: an invitation code opens one.
      throw redirect({ to: "/welcome" });
    } else {
      rememberOwner({ userId: data.user.id, email: data.user.email ?? "", isOwner: true });
    }
    const { data: isAdmin } = await supabase.rpc("is_admin");
    return { email: data.user.email ?? "", isOwner: !!isOwner, isAdmin: !!isAdmin, offline: false };
  },
  component: Layout,
});

function Layout() {
  const { email, isOwner, isAdmin, offline } = Route.useRouteContext();
  const router = useRouter();
  useEffect(() => {
    if (!offline) return;
    const recheck = () => {
      void router.invalidate();
    };
    window.addEventListener("online", recheck);
    return () => {
      window.removeEventListener("online", recheck);
    };
  }, [offline, router]);
  if (offline && !isOwner) {
    return (
      <main className="flex min-h-screen items-center justify-center px-4">
        <div className="max-w-sm text-center">
          <WifiOff className="mx-auto mb-4 size-8 text-muted-foreground" />
          <h1 className="text-lg font-semibold">You're offline</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            The Hub needs the internet to sign you in. After you've signed in once on this computer, Local models keeps working without a connection.
          </p>
          <Button className="mt-6" variant="outline" onClick={() => void router.invalidate()}>
            Try again
          </Button>
        </div>
      </main>
    );
  }
  if (!isOwner) {
    return (
      <main className="flex min-h-screen items-center justify-center px-4">
        <div className="max-w-sm text-center">
          <ShieldAlert className="mx-auto mb-4 size-8 text-warning" />
          <h1 className="text-lg font-semibold">Signed in as {email}</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Only the hub owner can manage resources here. If this is an agent account, connect your AI assistant to the hub's MCP address and sign in with it there; you'll get exactly what the owner granted.
          </p>
          <Button className="mt-6" variant="outline" onClick={() => supabase.auth.signOut()}>
            Sign out
          </Button>
        </div>
      </main>
    );
  }
  return (
    <AppShell email={email} offline={offline} admin={isAdmin}>
      <Outlet />
    </AppShell>
  );
}
