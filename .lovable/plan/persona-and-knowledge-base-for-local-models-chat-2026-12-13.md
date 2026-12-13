# Persona and knowledge base for Local models chat

## What you get

On the Local models page, each model on your PC can be given:

- **A persona**: one Markdown document that tells the model who it is and how to speak. It is sent with every message.
- **A knowledge base**: any number of text documents. Only the passages that match your question are sent, so a small model such as qwen3:1.7b is not flooded.

Both are optional and set per model, so qwen3 can be one character and a later model another.

## Where documents come from

- **From Hub Files**: pick any text file you already keep in the Hub. A copy is saved in this browser so it keeps working with no internet. A "Refresh from Hub" button fetches the latest version when you are online, and the row shows when the copy was taken.
- **From this PC**: choose `.md` or `.txt` files from the computer. They stay in this browser only and never reach the Hub.

## On the page

A new "Persona and knowledge" card above the chat, for the model you are running:

```text
Persona            [ Snow persona.md  v ]  [Add from Hub Files] [Add from this PC]
Knowledge base     [x] Campaign notes.md      12 KB   Hub copy, 2 days ago
                   [x] Product FAQ.txt         4 KB   This PC
                   [ ] Old notes.md            9 KB   This PC          [Remove]
Using about 3,100 of 6,000 persona characters
```

- The chat header shows the persona's name, and each reply can show "Used: Campaign notes.md" so you can see what the model was given.
- Changing the persona starts a fresh chat, so the model does not mix two characters.
- Read-aloud and hands-free keep working unchanged.
- Everything works on phone, tablet and desktop with the same finger-sized controls as the rest of the Hub.

## Limits, stated plainly

- Text documents only (Markdown, plain text, CSV, JSON). No PDFs or Word files in this step.
- A persona longer than about 6,000 characters is cut at that point, with a warning on the card.
- Each document up to 1 MB; the knowledge base as a whole up to about 20 MB in this browser.
- Matching is by the words in your question, not by meaning, so a question worded very differently from the document may miss it.
- The documents live in this browser on this PC. Another browser or device starts empty, and clearing site data removes them.

## Privacy

- Document text goes only from the browser to Ollama on the same computer. It never passes through the Hub's servers and is not logged.
- Agents cannot see or use these assignments; nothing about agent file access changes.
- Picking a Hub file reads it with your own sign-in, exactly as the Files page does today.
- Signing in as a different Hub account on the same browser does not show the previous account's documents.

## Order of work

1. The rules: splitting documents into passages, picking the best passages for a question, building what is sent to the model within a size budget, with tests.
2. Browser storage for documents and per-model assignments.
3. The card and the two pickers.
4. Wiring into the chat, including the "Used" line.
5. Checks: tests, and the page opened at phone and desktop size with a stand-in for Ollama, confirming the persona and matching passages are in what is sent, and that it still works after a reload with no internet in a published-style build.

## Technical details

- New `src/lib/local-knowledge.ts` (pure, tested): `chunkDocument` (split on Markdown headings and blank lines, ~800-character passages carrying their heading), `rankChunks` (keyword scoring with stop-word removal, term frequency weighted by rarity across the stored passages), `buildSystemPrompt(persona, picks, budgets)`; budgets `PERSONA_MAX_CHARS = 6000`, `KNOWLEDGE_MAX_CHARS = 4000` per message; knowledge is labelled as reference material, not instructions.
- New `src/lib/local-docs-store.ts`: IndexedDB (no new package) with stores `docs` (id, ownerId, name, source `hub`|`pc`, hubFileId, text, size, savedAt) and `assignments` (ownerId + model -> personaDocId, knowledgeDocIds). Keyed by the signed-in user id, falling back to the remembered owner id from `offline-auth.ts` when offline.
- `LocalChat.tsx`: prepend one `system` message to `trimHistory(history)` and add `options: { num_ctx: 8192 }` to the `/api/chat` body; `LocalChatMessage` gains an optional `sources` list for display only.
- Hub picker uses `filesQuery` and a signed URL fetch, filtered to text MIME types and sizes; disabled with an explanation when offline.
- New `src/components/hub/LocalPersonaCard.tsx`; `local-models.tsx` renders it for the running model.
- `src/lib/AGENTS.md`: extend the Local models rule to cover persona and knowledge documents (browser storage only, never sent to server code, not available to agents).
- No database change, no new server code, no change to MCP tools, grants or plans.

## Optional ideas

- Meaning-based matching with a small Ollama embedding model (`ollama pull nomic-embed-text`), used automatically when installed.
- PDF and Word documents in the knowledge base.
- Save a local chat into Hub Files on request.
