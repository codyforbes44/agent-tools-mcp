// Browser-only storage (IndexedDB) for Local models persona and knowledge documents. Never import from server
// code; call only from effects and event handlers. Documents are kept per signed-in owner on this browser.
import { NO_ASSIGNMENT, type LocalAssignment, type LocalDoc } from "@/lib/local-knowledge";

const DB_NAME = "hub-local-docs";
const DOCS = "docs";
const ASSIGNMENTS = "assignments";

type AssignmentRow = LocalAssignment & { key: string; ownerId: string };

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(DOCS)) db.createObjectStore(DOCS, { keyPath: "id" }).createIndex("ownerId", "ownerId");
      if (!db.objectStoreNames.contains(ASSIGNMENTS)) db.createObjectStore(ASSIGNMENTS, { keyPath: "key" });
    };
    req.onsuccess = () => { resolve(req.result); };
    req.onerror = () => { reject(req.error ?? new Error("Couldn't open document storage")); };
  });
}

async function run<T>(store: string, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(store, mode);
      const req = fn(tx.objectStore(store));
      tx.oncomplete = () => { resolve(req.result); };
      tx.onerror = () => { reject(tx.error ?? new Error("Document storage failed")); };
      tx.onabort = () => { reject(tx.error ?? new Error("Document storage failed")); };
    });
  } finally {
    db.close();
  }
}

const assignmentKey = (ownerId: string, model: string) => `${ownerId}::${model}`;

export async function listDocs(ownerId: string): Promise<LocalDoc[]> {
  const rows = await run<LocalDoc[]>(DOCS, "readonly", (s) => s.index("ownerId").getAll(ownerId));
  return rows.sort((a, b) => a.name.localeCompare(b.name));
}
export async function saveDoc(doc: LocalDoc): Promise<void> {
  await run(DOCS, "readwrite", (s) => s.put(doc));
}
export async function deleteDoc(id: string): Promise<void> {
  await run(DOCS, "readwrite", (s) => s.delete(id));
}
export async function getAssignment(ownerId: string, model: string): Promise<LocalAssignment> {
  const row = await run<AssignmentRow | undefined>(ASSIGNMENTS, "readonly", (s) => s.get(assignmentKey(ownerId, model)));
  return row ? { personaDocId: row.personaDocId, knowledgeDocIds: row.knowledgeDocIds } : NO_ASSIGNMENT;
}
export async function setAssignment(ownerId: string, model: string, a: LocalAssignment): Promise<void> {
  const row: AssignmentRow = { key: assignmentKey(ownerId, model), ownerId, ...a };
  await run(ASSIGNMENTS, "readwrite", (s) => s.put(row));
}
