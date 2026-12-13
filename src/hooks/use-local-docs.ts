import { useCallback, useEffect, useMemo, useState } from "react";
import { deleteDoc, getAssignment, listDocs, saveDoc, setAssignment } from "@/lib/local-docs-store";
import { NO_ASSIGNMENT, cleanAssignment, type LocalAssignment, type LocalDoc } from "@/lib/local-knowledge";
import { readRememberedOwner, storedSessionUserId } from "@/lib/offline-auth";

export type NewLocalDoc = { name: string; text: string; source: "hub" | "pc"; hubFileId: string | null };

/** Persona and knowledge documents kept in this browser for the signed-in owner, and what the given model uses. */
export function useLocalDocs(model: string | null) {
  const [ownerId, setOwnerId] = useState<string | null>(null);
  const [docs, setDocs] = useState<LocalDoc[]>([]);
  const [assignment, setAssign] = useState<LocalAssignment>(NO_ASSIGNMENT);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    // Read without a network call so this also works with no internet.
    let id: string | null = null;
    try { id = storedSessionUserId(window.localStorage); } catch { id = null; }
    setOwnerId(id ?? readRememberedOwner()?.userId ?? null);
  }, []);

  useEffect(() => {
    if (!ownerId) return;
    let live = true;
    setReady(false);
    setAssign(NO_ASSIGNMENT);
    void (async () => {
      try {
        const list = await listDocs(ownerId);
        const a = model ? await getAssignment(ownerId, model) : NO_ASSIGNMENT;
        if (!live) return;
        setDocs(list);
        setAssign(cleanAssignment(a, new Set(list.map((d) => d.id))));
        setReady(true);
      } catch {
        if (live) setFailed(true);
      }
    })();
    return () => { live = false; };
  }, [ownerId, model]);

  const assign = useCallback(async (next: LocalAssignment, among: readonly LocalDoc[]) => {
    if (!ownerId || !model) return;
    const clean = cleanAssignment(next, new Set(among.map((d) => d.id)));
    setAssign(clean);
    await setAssignment(ownerId, model, clean);
  }, [ownerId, model]);

  /** Saves a document; a Hub file added twice replaces its earlier copy and keeps its assignments. */
  const addDoc = useCallback(async (input: NewLocalDoc): Promise<LocalDoc | null> => {
    if (!ownerId) return null;
    const existing = input.hubFileId ? docs.find((d) => d.hubFileId === input.hubFileId) : undefined;
    const doc: LocalDoc = {
      id: existing?.id ?? crypto.randomUUID(), ownerId, name: input.name, source: input.source, hubFileId: input.hubFileId,
      text: input.text, size: new Blob([input.text]).size, savedAt: new Date().toISOString(),
    };
    await saveDoc(doc);
    setDocs((cur) => [...cur.filter((d) => d.id !== doc.id), doc].sort((a, b) => a.name.localeCompare(b.name)));
    return doc;
  }, [ownerId, docs]);

  const removeDoc = useCallback(async (id: string) => {
    await deleteDoc(id);
    const rest = docs.filter((d) => d.id !== id);
    setDocs(rest);
    await assign(assignment, rest);
  }, [docs, assignment, assign]);

  const persona = useMemo(() => docs.find((d) => d.id === assignment.personaDocId) ?? null, [docs, assignment.personaDocId]);
  const knowledge = useMemo(() => docs.filter((d) => assignment.knowledgeDocIds.includes(d.id)), [docs, assignment.knowledgeDocIds]);
  const setPersona = useCallback((id: string | null) => assign({ ...assignment, personaDocId: id }, docs), [assign, assignment, docs]);
  const setKnowledge = useCallback((id: string, on: boolean) => assign({
    ...assignment,
    knowledgeDocIds: on ? [...assignment.knowledgeDocIds, id] : assignment.knowledgeDocIds.filter((k) => k !== id),
  }, docs), [assign, assignment, docs]);

  return { ready, failed, docs, assignment, persona, knowledge, addDoc, removeDoc, setPersona, setKnowledge };
}
export type LocalDocsState = ReturnType<typeof useLocalDocs>;
