import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { Cpu, Download, Play, RefreshCw } from "lucide-react";
import { OLLAMA_BASE, formatBytes, ollamaErrorHint, originsCommand, parseOllamaTags, type LocalModel } from "@/lib/local-models";
import { CHATTERBOX_CHECK_COMMAND, HELPER_FILE, WHISPER_BASE, helperCommand, parseHelperHealth } from "@/lib/local-voice";
import { LocalChat } from "@/components/hub/LocalChat";
import { LocalPersonaCard } from "@/components/hub/LocalPersonaCard";
import { useLocalDocs } from "@/hooks/use-local-docs";
import { pageHead } from "@/lib/head";
import { PageHeader, EmptyState } from "@/components/hub/AppShell";
import { CopyButton, ListSkeleton, Section } from "@/components/hub/blocks";
import { Timestamp } from "@/components/hub/Timestamp";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/local-models")({
  head: () => pageHead("Local models", "Models installed in Ollama on this computer, with a chat that never leaves it."),
  component: LocalModelsPage,
});

type Status = { state: "checking" } | { state: "ok" } | { state: "down"; hint: string };
type Voice = { state: "checking" } | { state: "ready"; model: string; tts: boolean } | { state: "down" };

function LocalModelsPage() {
  const [status, setStatus] = useState<Status>({ state: "checking" });
  const [models, setModels] = useState<LocalModel[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const [voice, setVoice] = useState<Voice>({ state: "checking" });
  const localDocs = useLocalDocs(active);

  const checkVoice = useCallback(async (signal?: AbortSignal) => {
    setVoice({ state: "checking" });
    try {
      const res = await fetch(`${WHISPER_BASE}/health`, signal ? { signal } : {});
      const health = res.ok ? parseHelperHealth(await res.json()) : { ok: false, model: "", tts: false };
      setVoice(health.ok ? { state: "ready", model: health.model, tts: health.tts } : { state: "down" });
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return;
      setVoice({ state: "down" });
    }
  }, []);

  const load = useCallback(async (signal?: AbortSignal) => {
    void checkVoice(signal);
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
  }, [checkVoice]);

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

      <p className="mb-1 flex items-center gap-2 text-sm" role="status">
        <span className={cn("size-2 shrink-0 rounded-full", status.state === "ok" ? "bg-primary" : status.state === "down" ? "bg-destructive" : "bg-muted-foreground/50")} />
        {status.state === "ok" ? `Ollama is running · ${models.length} ${models.length === 1 ? "model" : "models"}` : status.state === "down" ? "Ollama not found" : "Looking for Ollama…"}
      </p>
      <p className="mb-4 flex items-center gap-2 text-sm text-muted-foreground" role="status">
        <span className={cn("size-2 shrink-0 rounded-full", voice.state === "ready" ? "bg-primary" : "bg-muted-foreground/50")} />
        {voice.state === "ready" ? `Voice input ready${voice.model ? ` · Whisper ${voice.model}` : ""}${voice.tts ? " · Chatterbox voice available" : ""}` : voice.state === "down" ? "Voice input off · helper not running" : "Looking for the voice helper…"}
      </p>

      {status.state === "checking" && models.length === 0 && <ListSkeleton rows={3} />}
      {status.state === "down" && <Setup hint={status.hint} />}
      {status.state === "ok" && models.length === 0 && (
        <EmptyState icon={Cpu} title="No models installed yet" body="Install one in PowerShell, for example: ollama pull qwen3:1.7b — then press Refresh." />
      )}

      {models.length > 0 && status.state !== "down" && (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
          <div className="grid content-start gap-6">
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
          {active && <LocalPersonaCard model={active} state={localDocs} />}
          </div>

          {active ? (
            <LocalChat key={`${active}:${localDocs.assignment.personaDocId ?? ""}`} persona={localDocs.persona} knowledge={localDocs.knowledge} model={active} models={chatModels} onSwitch={setActive} voiceReady={voice.state === "ready"} ttsAvailable={voice.state === "ready" && voice.tts} />
          ) : (
            <EmptyState icon={Play} title="Pick a model to chat" body="Press Run next to a model. The first reply can take a moment while the model loads." />
          )}
        </div>
      )}

      {voice.state === "down" && status.state === "ok" && <VoiceSetup />}
      {voice.state === "ready" && !voice.tts && status.state === "ok" && <ChatterboxSetup />}
    </>
  );
}

function VoiceSetup() {
  const [origin, setOrigin] = useState("");
  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);
  const cmd = helperCommand(origin);
  return (
    <div className="mt-6">
      <Section title="Voice input (optional)">
        <p className="text-sm text-muted-foreground">
          Speak instead of typing. A small helper program on this computer turns your voice into text with Whisper; recordings never leave this computer.
        </p>
        <ol className="mt-4 list-decimal space-y-3 pl-5 text-sm">
          <li>
            Download the helper and save it in <code className="font-mono text-xs">C:\.Dev\Whisper</code>.
            <div className="mt-2">
              <Button asChild variant="outline" size="sm" className="min-h-11 sm:min-h-9">
                <a href={`/${HELPER_FILE}`} download={HELPER_FILE}><Download /> Download helper</a>
              </Button>
            </div>
          </li>
          <li>
            Open PowerShell and run this, then leave the window open:
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
              <code className="block overflow-x-auto rounded-md border bg-muted px-3 py-2 font-mono text-xs">{cmd}</code>
              <CopyButton text={cmd} label="Copy command" />
            </div>
          </li>
          <li>When the window says "Ready", press Refresh here. A microphone button appears next to the message box.</li>
        </ol>
      </Section>
    </div>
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

function ChatterboxSetup() {
  return (
    <details className="mt-6 rounded-lg border bg-card p-4 text-sm sm:p-5">
      <summary className="cursor-pointer select-none font-semibold">Optional: Chatterbox voice for spoken replies</summary>
      <p className="mt-3 text-muted-foreground">
        Replies can already be read aloud with the built-in voice. Chatterbox sounds more natural but must be installed in the same Python environment the helper runs in, and it is slow without a graphics card.
      </p>
      <ol className="mt-4 list-decimal space-y-3 pl-5">
        <li>
          Check whether it is installed:
          <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
            <code className="block overflow-x-auto rounded-md border bg-muted px-3 py-2 font-mono text-xs">{CHATTERBOX_CHECK_COMMAND}</code>
            <CopyButton text={CHATTERBOX_CHECK_COMMAND} label="Copy command" />
          </div>
        </li>
        <li>An error means it isn't installed there. Chatterbox usually needs its own Python 3.11 environment with <code className="font-mono text-xs">chatterbox-tts</code> and <code className="font-mono text-xs">faster-whisper</code> installed; start the helper from that environment instead.</li>
        <li>Download the newest helper file, restart it, and press Refresh. "Chatterbox" then appears in the voice list under Read replies aloud.</li>
      </ol>
      <Button asChild variant="outline" size="sm" className="mt-4 min-h-11 sm:min-h-9">
        <a href={`/${HELPER_FILE}`} download={HELPER_FILE}><Download /> Download helper</a>
      </Button>
    </details>
  );
}
