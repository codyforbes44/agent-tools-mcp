# Local models: keep working after a reload with no internet

## What happens today

- With the page already open, chatting works offline, because the chat goes straight from the browser to Ollama on the same PC.
- Reloading the page offline fails for two reasons, both confirmed in the code:
  1. The Hub's pages are fetched from the internet on every load; nothing is kept on the PC.
  2. Every signed-in page first checks your sign-in with the Hub's servers, and with no internet that check fails and sends you to the login page.

## What you will get

- After you have opened the live Hub (`tah.3bi.io`) once while online and signed in, the Local models page reopens and reloads with no internet, lists your Ollama models and chats as before.
- A small "Offline" note in the page header while there is no connection.
- Other Hub pages (Files, Secrets, Agents and so on) need the internet for their data. Offline they show a short "You're offline — Local models still works" message with a link, instead of a broken page or the login screen.
- Works only on the published Hub, not in the preview inside this editor.
- Nothing changes about chats: they still never reach the Hub and are never saved.

## Steps

1. Keep a copy of the Hub's pages on the PC
   - Add offline support so the browser stores the Hub's page files after the first online visit and updates them automatically when a new version is published.
   - Online behaviour is unchanged: the newest version is always fetched first, the stored copy is used only when the internet is unreachable.
   - Off in the editor preview; a `?sw=off` address switch turns it off on any device if it ever misbehaves.

2. Let the sign-in check work offline
   - While online: unchanged, full check with the Hub's servers; additionally remember on this PC who was signed in and that they were the owner (no keys or tokens beyond what the browser already holds).
   - While offline: accept the sign-in already stored in this browser only if it matches the remembered owner. If there is no stored sign-in, show the offline message rather than the login page.
   - Signing out clears the remembered owner note.
   - This unlocks only the page frame offline. All Hub data stays protected by the servers exactly as now, since nothing can be read without a connection.

3. Offline messages
   - Header shows "Offline" when the connection drops and clears when it returns.
   - Pages that need Hub data show the offline message with a link to Local models.

4. Checks
   - Tests for the offline sign-in rule: remembered owner + matching stored sign-in is let through; mismatched or missing sign-in is not; online path never uses the remembered note.
   - Run all tests and the build; confirm the built site contains the offline file list.
   - Preview check that online behaviour and the Local models page are unchanged.
   - A true offline reload can only be confirmed by you on the published Hub: open Local models online once, disconnect, reload.

## Technical details

- `vite-plugin-pwa` with `generateSW`, `registerType: "autoUpdate"`, `injectRegister: null`, `devOptions.enabled: false`, `outDir: "dist/client"`, `workbox.navigateFallback: null`, filename `/sw.js`.
- Runtime caching: `NetworkFirst` for same-origin navigations (excluding `/~oauth`, `/api/`, `/mcp`, `/game/`), `CacheFirst` for hashed built assets only. No API, backend or Ollama responses are cached.
- One guarded registration module (`src/lib/pwa-register.ts`): refuses in dev, iframes, preview hosts and with `?sw=off`, unregistering any `/sw.js` there; after registering, adds the current path and `/local-models` to the workbox runtime cache.
- `src/lib/offline-auth.ts`: pure rule `offlineAccess(navigatorOnline, session, remembered)` plus localStorage read/write of `{ userId, email, isOwner }`.
- `src/routes/_authenticated/route.tsx`: if `navigator.onLine === false` (or `getUser` fails with a network error), use `supabase.auth.getSession()` and the rule above; return `{ email, isOwner, offline: true }`. `AppShell` shows the badge; a shared `OfflineNotice` renders in place of `<Outlet />` for every route except `/local-models`.
- No database, permission, MCP or agent changes. Record the offline rule in `AGENTS.md`.

## Optional ideas

- Install the Hub as an app icon on the PC, so Local models opens from the desktop.
