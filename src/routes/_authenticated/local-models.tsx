import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Cpu, Play, RefreshCw, Send, Square, Trash2 } from "lucide-react";
import {
  OLLAMA_BASE, formatBytes, ollamaErrorHint, originsCommand, parseChatChunk, parseOllamaTags, trimHistory,
  type LocalChatMessage, type LocalModel,
} from "@/lib/local-models";
import { pageHead } from "@/lib/head";
import { PageHeader, EmptyState } from "@/components/hub/AppShell";
import { CopyButton, ListSkeleton, Section } from "@/components/hub/blocks";
import { Timestamp } from "@/components/hub/Timestamp";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/local-models")({
  head: () => pageHead("Local models", "Models installed in Ollama on this computer, with a chat that never leaves it."),
  component: LocalModelsPage,
});

type Status = { state: "checking" } | { state: "ok" } | { state: "down"; hint: string };

function LocalModelsPage() {
  const [status, setStatus] = useState<Status>({ state: "checking" });
  const [models, setModels] = useState<LocalModel[]>([]);
  const [active, setActive] = useState<string | null>(null);

  const load = useCallback(async (signal?: AbortSignal) => {
    setStatus({ state: "checking" });
    try {
      const res = await fetch(`${OLLAMA_BASE}/api/tags`, signal ? { signal } : {});
      if (!res.ok) { setStatus({ state: "down", hint: ollamaErrorHint(res.status) }); return; }
      const list = parseOllamaTags(await res.json());
      setModels(list);
      setActive((cur) => (cur && list.some((m) => m.name === cur && m.chat) ? cur : null));
      setStatus({ state: "ok" });
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return;
      setStatus({ state: "down", hint: ollamaErrorHint(null) });
    }
  }, []);

  useEffect(() => {
    const ctl = new AbortController();
    void load(ctl.signal);
    return () => { ctl.abort(); };
  }, [load]);

  const chatModels = models.filter((m) => m.chat);

  return (
    <>
      <PageHeader
        eyebrow="On this computer"
        title="Local models"
        description="Every model installed in Ollama on the computer you're using. Chats go straight from this browser to Ollama; the Hub never sees or saves them."
        actions={
          <Button variant="outline" size="sm" onClick={() => void load()} disabled={status.state === "checking"}>
            <RefreshCw className={cn(status.state === "checking" && "animate-spin")} /> Refresh
          </Button>
        }
      />

      <p className="mb-4 flex items-center gap-2 text-sm" role="status">
        <span className={cn("size-2 shrink-0 rounded-full", status.state === "ok" ? "bg-primary" : status.state === "down" ? "bg-destructive" : "bg-muted-foreground/50")} />
        {status.state === "ok" ? `Ollama is running · ${models.length} ${models.length === 1 ? "model" : "models"}` : status.state === "down" ? "Ollama not found" : "Looking for Ollama…"}
      </p>

      {status.state === "checking" && models.length === 0 && <ListSkeleton rows={3} />}
      {status.state === "down" && <Setup hint={status.hint} />}
      {status.state === "ok" && models.length === 0 && (
        <EmptyState icon={Cpu} title="No models installed yet" body="Install one in PowerShell, for example: ollama pull qwen3:1.7b — then press Refresh." />
      )}

      {models.length > 0 && status.state !== "down" && (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
          <Section title="Installed models">
            <ul className="divide-y divide-border">
              {models.map((m) => (
                <li key={m.name} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3">
                  <div className="min-w-0">
                    <h3 className="truncate font-mono text-sm font-medium">{m.name}</h3>
                    <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                      <span>{formatBytes(m.size)}</span>
                      {m.family && <span>· {m.family}</span>}
                      {m.parameterSize && <span>· {m.parameterSize}</span>}
                      {m.quantization && <span>· {m.quantization}</span>}
                      {m.modifiedAt && <span>· changed <Timestamp iso={m.modifiedAt} /></span>}
                    </p>
                  </div>
                  {m.chat ? (
                    <Button
                      size="sm" variant={active === m.name ? "secondary" : "default"} className="min-h-11 sm:min-h-9"
                      aria-label={`Run ${m.name}`} aria-pressed={active === m.name} onClick={() => setActive(m.name)}
                    >
                      <Play /> {active === m.name ? "Running" : "Run"}
                    </Button>
                  ) : (
                    <Badge variant="outline">Not a chat model</Badge>
                  )}
                </li>
              ))}
            </ul>
          </Section>

          {active ? (
            <Chat key={active} model={active} models={chatModels} onSwitch={setActive} />
          ) : (
            <EmptyState icon={Play} title="Pick a model to chat" body="Press Run next to a model. The first reply can take a moment while the model loads." />
          )}
        </div>
      )}
    </>
  );
}

function Setup({ hint }: { hint: string }) {
  const [origin, setOrigin] = useState("");
  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);
  const cmd = originsCommand(origin);
  return (
    <Section title="One-time setup on this computer">
      <p className="text-sm text-muted-foreground">{hint}</p>
      <ol className="mt-4 list-decimal space-y-3 pl-5 text-sm">
        <li>Install Ollama from ollama.com if it isn't on this computer, and make sure it is running (look for its icon near the clock).</li>
        <li>
          Open PowerShell and run this so Ollama accepts the Hub:
          <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
            <code className="block overflow-x-auto rounded-md border bg-muted px-3 py-2 font-mono text-xs">{cmd}</code>
            <CopyButton text={cmd} label="Copy command" />
          </div>
        </li>
        <li>Quit Ollama from its icon near the clock, then start it again.</li>
        <li>Come back here in Chrome or Edge and press Refresh. If the browser asks to let this site reach devices on your local network, allow it.</li>
      </ol>
      <p className="mt-4 text-xs text-muted-foreground">This page only works on the computer where Ollama runs. On a phone or another computer it will always say Ollama wasn't found.</p>
    </Section>
  );
}

function Chat({ model, models, onSwitch }: { model: string; models: LocalModel[]; onSwitch: (name: string) => void }) {
  const [messages, setMessages] = useState<LocalChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ctlRef = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return () => { ctlRef.current?.abort(); };
  }, []);
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "nearest" });
  }, [messages]);

  const send = async () => {
    const text = draft.trim();
    if (!text || busy) return;
    const history = [...messages, { role: "user" as const, content: text }];
    setMessages([...history, { role: "assistant", content: "" }]);
    setDraft("");
    setError(null);
    setBusy(true);
    const ctl = new AbortController();
    ctlRef.current = ctl;
    const append = (piece: string) => {
      setMessages((cur) => {
        const last = cur[cur.length - 1];
        if (!last || last.role !== "assistant") return cur;
        return [...cur.slice(0, -1), { role: "assistant", content: last.content + piece }];
      });
    };
    try {
      const res = await fetch(`${OLLAMA_BASE}/api/chat`, {
        method: "POST", signal: ctl.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model, stream: true, messages: trimHistory(history) }),
      });
      if (!res.ok || !res.body) { setError(ollamaErrorHint(res.status)); return; }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      const handle = (line: string) => {
        const chunk = parseChatChunk(line);
        if (chunk.error) setError(`Ollama: ${chunk.error}`);
        if (chunk.content) append(chunk.content);
      };
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        lines.forEach(handle);
      }
      handle(buffer);
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError")) setError(ollamaErrorHint(null));
    } finally {
      if (ctlRef.current === ctl) ctlRef.current = null;
      setBusy(false);
      setMessages((cur) => (cur[cur.length - 1]?.role === "assistant" && !cur[cur.length - 1]?.content ? cur.slice(0, -1) : cur));
    }
  };

  return (
    <Section
      title={<span className="font-mono">{model}</span>}
      actions={
        <>
          {models.length > 1 && (
            <select
              aria-label="Switch model" value={model} disabled={busy} onChange={(e) => onSwitch(e.target.value)}
              className="h-9 max-w-40 rounded-md border border-input bg-background px-2 text-sm"
            >
              {models.map((m) => <option key={m.name} value={m.name}>{m.name}</option>)}
            </select>
          )}
          <Button size="sm" variant="ghost" disabled={busy || messages.length === 0} onClick={() => { setMessages([]); setError(null); }}>
            <Trash2 /> Clear
          </Button>
        </>
      }
    >
      <div className="max-h-[55dvh] min-h-48 space-y-3 overflow-y-auto pr-1" aria-live="polite" aria-label={`Chat with ${model}`}>
        {messages.length === 0 && <p className="py-10 text-center text-sm text-muted-foreground">Say something to {model}. This chat stays on this computer and disappears when you leave the page.</p>}
        {messages.map((m, i) => (
          <div key={i} className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}>
            <p className={cn("max-w-[85%] whitespace-pre-wrap break-words rounded-lg px-3 py-2 text-sm", m.role === "user" ? "bg-primary text-primary-foreground" : "border bg-muted")}>
              {m.content || <span className="text-muted-foreground">Thinking…</span>}
            </p>
          </div>
        ))}
        <div ref={endRef} />
      </div>
      {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
      <form className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2" onSubmit={(e) => { e.preventDefault(); void send(); }}>
        <Textarea
          aria-label={`Message to ${model}`} placeholder="Type a message…" rows={2} value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(); } }}
        />
        {busy ? (
          <Button type="button" variant="outline" className="min-h-11" onClick={() => ctlRef.current?.abort()}><Square /> Stop</Button>
        ) : (
          <Button type="submit" className="min-h-11" disabled={!draft.trim()}><Send /> Send</Button>
        )}
      </form>
    </Section>
  );
}
