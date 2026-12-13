// Offline access to the owner's page frame. With no internet nothing in the Hub's data can be read anyway;
// this only lets the Local models page (browser-to-Ollama) reopen on a PC where the owner signed in before.
export type RememberedOwner = { userId: string; email: string; isOwner: boolean };
export type OfflineAccess = { ok: true; email: string } | { ok: false };

export const REMEMBERED_OWNER_KEY = "hub.offline-owner";
/** The only owner page that works with no internet. */
export const OFFLINE_PAGE = "/local-models";

/**
 * Lets a page open without the server check only when the browser is offline, a sign-in is still stored
 * in this browser, and it belongs to the owner remembered from the last online check.
 */
export function offlineAccess(online: boolean, sessionUserId: string | null, remembered: RememberedOwner | null): OfflineAccess {
  if (online) return { ok: false };
  if (!sessionUserId || !remembered || !remembered.isOwner) return { ok: false };
  if (remembered.userId !== sessionUserId) return { ok: false };
  return { ok: true, email: remembered.email };
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

export function parseRememberedOwner(raw: string | null): RememberedOwner | null {
  if (!raw) return null;
  try {
    const v: unknown = JSON.parse(raw);
    if (!isRecord(v)) return null;
    const userId = v["userId"];
    const email = v["email"];
    if (typeof userId !== "string" || !userId || typeof email !== "string" || v["isOwner"] !== true) return null;
    return { userId, email, isOwner: true };
  } catch {
    return null;
  }
}

/** User id of the sign-in the browser already stores, read without any network call. */
export function storedSessionUserId(storage: Pick<Storage, "length" | "key" | "getItem">): string | null {
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (!key || !/^sb-.+-auth-token$/.test(key)) continue;
    try {
      const v: unknown = JSON.parse(storage.getItem(key) ?? "");
      if (!isRecord(v)) continue;
      const user = v["user"];
      if (isRecord(user) && typeof user["id"] === "string" && user["id"]) return user["id"];
    } catch {
      // not a session entry
    }
  }
  return null;
}

// Browser-only helpers: call from beforeLoad on ssr:false routes, effects or handlers.
export function readRememberedOwner(): RememberedOwner | null {
  try {
    return parseRememberedOwner(window.localStorage.getItem(REMEMBERED_OWNER_KEY));
  } catch {
    return null;
  }
}
export function rememberOwner(owner: RememberedOwner): void {
  try {
    window.localStorage.setItem(REMEMBERED_OWNER_KEY, JSON.stringify(owner));
  } catch {
    // storage unavailable: offline reopening simply stays off
  }
}
export function forgetOwner(): void {
  try {
    window.localStorage.removeItem(REMEMBERED_OWNER_KEY);
  } catch {
    // nothing to clear
  }
}
