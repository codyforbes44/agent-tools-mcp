import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { FolderOpen, HardDrive, Loader2, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { filesQuery, type FileRow } from "@/lib/hub-queries";
import { formatBytes } from "@/lib/local-models";
import { PERSONA_MAX_CHARS, docProblem, isTextDoc, type LocalDoc } from "@/lib/local-knowledge";
import type { LocalDocsState } from "@/hooks/use-local-docs";
import { useOnline } from "@/hooks/use-online";
import { ConfirmButton, ListSkeleton, ResponsiveDialog, Section } from "@/components/hub/blocks";
import { Timestamp } from "@/components/hub/Timestamp";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

async function readHubFile(storagePath: string): Promise<string | null> {
  const { data, error } = await supabase.storage.from("agent-files").createSignedUrl(storagePath, 300);
  if (error || !data) return null;
  const res = await fetch(data.signedUrl);
  return res.ok ? res.text() : null;
}

/** Persona and knowledge documents for one local model. Document text stays in this browser and goes only to Ollama. */
export function LocalPersonaCard({ model, state }: { model: string; state: LocalDocsState }) {
  const { docs, assignment, persona, ready, failed } = state;
  const online = useOnline();
  const fileInput = useRef<HTMLInputElement | null>(null);
  const [hubOpen, setHubOpen] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const libraryBytes = docs.reduce((n, d) => n + d.size, 0);

  const addFromPc = async (files: FileList | null) => {
    if (!files) return;
    let used = libraryBytes;
    for (const file of Array.from(files)) {
      const problem = docProblem(file.name, file.type, file.size, used);
      if (problem) { toast.error(problem); continue; }
      try {
        const saved = await state.addDoc({ name: file.name, text: await file.text(), source: "pc", hubFileId: null });
        if (saved) { used += saved.size; toast.success(`Added ${file.name}`); }
      } catch {
        toast.error(`Couldn't save ${file.name} in this browser.`);
      }
    }
    if (fileInput.current) fileInput.current.value = "";
  };

  const addFromHub = async (file: Pick<FileRow, "id" | "name" | "storage_path" | "mime_type" | "size_bytes">, replacing?: LocalDoc) => {
    const problem = docProblem(file.name, file.mime_type, file.size_bytes, libraryBytes - (replacing?.size ?? 0));
    if (problem) { toast.error(problem); return; }
    setBusyId(file.id);
    try {
      const text = await readHubFile(file.storage_path);
      if (text === null) { toast.error(`Couldn't read ${file.name} from the Hub.`); return; }
      await state.addDoc({ name: file.name, text, source: "hub", hubFileId: file.id });
      toast.success(replacing ? `Refreshed ${file.name}` : `Added ${file.name}`);
    } catch {
      toast.error(`Couldn't save ${file.name} in this browser.`);
    } finally {
      setBusyId(null);
    }
  };

  const refresh = async (doc: LocalDoc) => {
    if (!doc.hubFileId) return;
    setBusyId(doc.hubFileId);
    const { data, error } = await supabase.from("files").select("id, name, storage_path, mime_type, size_bytes").eq("id", doc.hubFileId).maybeSingle();
    setBusyId(null);
    if (error) { toast.error("Couldn't reach the Hub."); return; }
    if (!data) { toast.error(`${doc.name} is no longer in Hub Files. The copy in this browser is kept.`); return; }
    await addFromHub(data, doc);
  };

  if (failed) {
    return (
      <Section title="Persona and knowledge">
        <p className="text-sm text-muted-foreground">This browser won't let the Hub keep documents (private windows often block it), so a persona and knowledge base can't be used here.</p>
      </Section>
    );
  }

  return (
    <Section title="Persona and knowledge">
      <p className="text-sm text-muted-foreground">
        Give <span className="font-mono">{model}</span> a character and documents to answer from. They are kept in this browser and sent only to Ollama on this computer.
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        <Button type="button" variant="outline" size="sm" disabled={!online || !ready} onClick={() => setHubOpen(true)}>
          <FolderOpen /> Add from Hub Files
        </Button>
        <Button type="button" variant="outline" size="sm" disabled={!ready} onClick={() => fileInput.current?.click()}>
          <HardDrive /> Add from this PC
        </Button>
        <input
          ref={fileInput} type="file" multiple hidden accept=".md,.markdown,.txt,.csv,.json,.yaml,.yml,text/*"
          aria-label="Choose documents from this PC" onChange={(e) => { void addFromPc(e.target.files); }}
        />
      </div>
      {!online && <p className="mt-2 text-xs text-muted-foreground">Hub Files need internet. Documents already added keep working.</p>}

      {!ready ? <div className="mt-4"><ListSkeleton rows={2} /></div> : docs.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">No documents yet. Add a Markdown or text file, then choose it as the persona or tick it for the knowledge base.</p>
      ) : (
        <>
          <div className="mt-5 grid gap-1.5">
            <Label htmlFor="persona-doc">Persona</Label>
            <select
              id="persona-doc" value={assignment.personaDocId ?? ""}
              onChange={(e) => { void state.setPersona(e.target.value || null); }}
              className="h-11 w-full min-w-0 rounded-md border border-input bg-background px-2 text-sm md:h-9"
            >
              <option value="">No persona</option>
              {docs.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
            <p className="text-xs text-muted-foreground">
              {persona
                ? persona.text.trim().length > PERSONA_MAX_CHARS
                  ? `This persona is ${persona.text.trim().length.toLocaleString()} characters; only the first ${PERSONA_MAX_CHARS.toLocaleString()} are sent.`
                  : `Sent with every message · ${persona.text.trim().length.toLocaleString()} of ${PERSONA_MAX_CHARS.toLocaleString()} characters. Changing it starts a new chat.`
                : "The model answers as itself."}
            </p>
          </div>

          <h3 className="mt-5 text-sm font-medium">Knowledge base</h3>
          <p className="mt-1 text-xs text-muted-foreground">Only the passages that share words with your question are sent.</p>
          <ul className="mt-2 divide-y divide-border">
            {docs.map((d) => {
              const isPersona = d.id === assignment.personaDocId;
              const checked = assignment.knowledgeDocIds.includes(d.id);
              return (
                <li key={d.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 py-2">
                  <label className="flex min-h-11 min-w-0 items-center gap-3">
                    <Checkbox
                      checked={checked} disabled={isPersona} aria-label={`Use ${d.name} as knowledge`}
                      onCheckedChange={(on) => { void state.setKnowledge(d.id, on === true); }}
                    />
                    <span className="min-w-0">
                      <span className="block break-words text-sm">{d.name}</span>
                      <span className="block text-xs text-muted-foreground">
                        {formatBytes(d.size)} · {d.source === "hub" ? <>Hub copy, <Timestamp iso={d.savedAt} /></> : "This PC"}{isPersona ? " · persona" : ""}
                      </span>
                    </span>
                  </label>
                  <div className="flex items-center gap-1">
                    {d.source === "hub" && (
                      <Button
                        type="button" size="icon" variant="ghost" className="size-11 md:size-9" disabled={!online || busyId === d.hubFileId}
                        aria-label={`Refresh ${d.name} from Hub`} onClick={() => { void refresh(d); }}
                      >
                        {busyId === d.hubFileId ? <Loader2 className="animate-spin" /> : <RefreshCw />}
                      </Button>
                    )}
                    <ConfirmButton
                      size="icon" variant="ghost" className="size-11 md:size-9" aria-label={`Remove ${d.name}`}
                      title={`Remove ${d.name}?`}
                      body={d.source === "hub" ? "This removes the copy kept in this browser, for every local model. The file in Hub Files is not touched." : "This removes the copy kept in this browser, for every local model. The file on your PC is not touched."}
                      confirmLabel="Remove" onConfirm={() => { void state.removeDoc(d.id); }}
                    >
                      <Trash2 />
                    </ConfirmButton>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}

      <ResponsiveDialog open={hubOpen} onOpenChange={setHubOpen} title="Add from Hub Files" description="Text documents up to 1 MB. A copy is kept in this browser so it works with no internet.">
        {hubOpen && <HubPicker docs={docs} busyId={busyId} onAdd={(f) => { void addFromHub(f, docs.find((d) => d.hubFileId === f.id)); }} />}
      </ResponsiveDialog>
    </Section>
  );
}

function HubPicker({ docs, busyId, onAdd }: { docs: LocalDoc[]; busyId: string | null; onAdd: (f: FileRow) => void }) {
  const { data, isPending, isError } = useQuery(filesQuery);
  if (isPending) return <ListSkeleton rows={3} />;
  if (isError) return <p className="text-sm text-destructive">Couldn't load your Hub Files.</p>;
  const files = data.filter((f) => isTextDoc(f.name, f.mime_type));
  if (files.length === 0) return <p className="text-sm text-muted-foreground">No text documents in Hub Files yet.</p>;
  return (
    <ul className="max-h-[60dvh] divide-y divide-border overflow-y-auto">
      {files.map((f) => {
        const have = docs.some((d) => d.hubFileId === f.id);
        return (
          <li key={f.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2">
            <div className="min-w-0">
              <p className="break-words text-sm">{f.name}</p>
              <p className="text-xs text-muted-foreground">{f.folder ? `${f.folder} · ` : ""}{formatBytes(f.size_bytes)}</p>
            </div>
            <Button type="button" size="sm" variant={have ? "ghost" : "outline"} disabled={busyId === f.id} aria-label={`${have ? "Refresh" : "Add"} ${f.name}`} onClick={() => onAdd(f)}>
              {busyId === f.id ? <Loader2 className="animate-spin" /> : have ? "Refresh" : "Add"}
            </Button>
          </li>
        );
      })}
    </ul>
  );
}
