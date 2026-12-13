import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { Copy, ShieldCheck } from "lucide-react";
import { pageHead } from "@/lib/head";
import { SITE_URL } from "@/lib/brand";
import { PageHeader } from "@/components/hub/AppShell";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/_authenticated/connect")({
  head: () => pageHead("Connect", "Connect Claude, ChatGPT, Cursor and other AI clients to your hub."),
  component: ConnectPage,
});

const TOOLS = [
  ["whoami", "read", "The agent's identity and permissions"],
  ["list_files", "read", "Files you made available to agents"],
  ["read_file", "read", "Read a visible file's contents"],
  ["upload_file", "write", "Create a file (needs read & write access)"],
  ["delete_file", "destructive", "Delete a visible file (needs read & write access)"],
  ["list_secrets", "read", "Names of secrets granted to the agent — no values"],
  ["get_secret", "read", "A granted secret's value; protected secrets are never shared"],
  ["list_activity", "read", "The agent's own recent calls"],
  ["list_remote_servers", "read", "Remote servers granted to the agent"],
  ["list_remote_tools", "read", "Tools it may call on a granted server"],
  ["call_remote_tool", "tool call", "Run a granted remote tool through the hub — Zapier actions run here, there is no separate Zapier tool"],
  ["summarize_result", "write", "Turn a result into a summary file"],
  ["list_instructions", "read", "Instructions sent to the hub's inbox (needs permission)"],
  ["mark_instructions_read", "write", "Mark inbox instructions as handled"],
  ["pull_conversation", "tool call", "Save a companion's recent conversation"],
  ["ask_meta_model", "tool call", "Ask the Meta model (needs permission, daily limit)"],
  ["call_external_api", "tool call", "Send a request to a granted API service; the hub adds its key"],
] as const;

function CopyBlock({ text }: { text: string }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
      <pre className="overflow-x-auto rounded-md border bg-background p-3 font-mono text-xs leading-relaxed">{text}</pre>
      <button
        aria-label="Copy"
        onClick={() => { void navigator.clipboard.writeText(text); toast.success("Copied"); }}
        className="flex size-11 items-center justify-center rounded-md border text-muted-foreground hover:bg-accent hover:text-foreground"
      >
        <Copy className="size-4" />
      </button>
    </div>
  );
}

function ConnectPage() {
  // Always the live address: a preview address can't be reached by an outside assistant.
  const url = `${SITE_URL}/mcp`;

  return (
    <>
      <PageHeader eyebrow="Set up" title="Connect an agent" description="Give your assistant this address. The first time it connects you sign in and approve it." />

      <section className="rounded-lg border bg-card p-4 sm:p-5">
        <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">Your Hub address (MCP)</p>
        <div className="mt-2"><CopyBlock text={url} /></div>
        <p className="mt-3 flex items-start gap-2 text-xs text-muted-foreground">
          <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-primary" />
          Each assistant signs in, and you approve it the first time it connects. It starts with no access to your files.
        </p>
      </section>

      <section className="mt-6">
        <Tabs defaultValue="claude">
          <TabsList className="grid h-auto w-full grid-cols-4 sm:inline-grid sm:w-auto">
            <TabsTrigger className="min-h-10" value="claude">Claude</TabsTrigger>
            <TabsTrigger className="min-h-10" value="chatgpt">ChatGPT</TabsTrigger>
            <TabsTrigger className="min-h-10" value="cursor">Cursor</TabsTrigger>
            <TabsTrigger className="min-h-10" value="other">Other</TabsTrigger>
          </TabsList>
          <TabsContent value="claude" className="space-y-3 pt-3 text-sm text-muted-foreground">
            <p>In Claude, open <span className="text-foreground">Settings → Connectors → Add custom connector</span>, paste the URL and connect. For Claude Code:</p>
            <CopyBlock text={`claude mcp add --transport http agent-hub ${url}`} />
          </TabsContent>
          <TabsContent value="chatgpt" className="space-y-3 pt-3 text-sm text-muted-foreground">
            <p>In ChatGPT, open <span className="text-foreground">Settings → Connectors → Create</span>, paste the URL, choose OAuth and connect.</p>
          </TabsContent>
          <TabsContent value="cursor" className="space-y-3 pt-3 text-sm text-muted-foreground">
            <p>Add this to <span className="font-mono text-foreground">~/.cursor/mcp.json</span>:</p>
            <CopyBlock text={JSON.stringify({ mcpServers: { "agent-hub": { url } } }, null, 2)} />
          </TabsContent>
          <TabsContent value="other" className="space-y-3 pt-3 text-sm text-muted-foreground">
            <p>Any client that supports remote MCP over Streamable HTTP with OAuth works. Use the URL above; the client registers itself automatically.</p>
          </TabsContent>
        </Tabs>
      </section>

      <section className="mt-8">
        <h2 className="mb-3 text-sm font-semibold">Tools agents get ({TOOLS.length})</h2>
        <ul className="divide-y rounded-lg border bg-card">
          {TOOLS.map(([name, kind, desc]) => (
            <li key={name} className="grid grid-cols-1 gap-1 px-4 py-2.5 sm:grid-cols-[200px_90px_minmax(0,1fr)]">
              <code className="font-mono text-xs text-primary">{name}</code>
              <span className={kind === "destructive" ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>{kind}</span>
              <span className="text-sm text-muted-foreground">{desc}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
