// Life Companions are remote MCP servers that offer both "ask" and "say" (Animate characters such as Ani and Asami).
// Messages they send to their inbox are held until the owner approves them.
export const COMPANION_TOOLS = ["ask", "say"] as const;

export type CompanionMessage = { id: string; server_id: string | null; text: string; created_at: string; read_at: string | null; approved_at: string | null };

export function isCompanion(s: { kind: string; tools: ReadonlyArray<{ name: string }> }) {
  return s.kind === "mcp" && COMPANION_TOOLS.every((t) => s.tools.some((x) => x.name === t));
}

export type CompanionState = "ready" | "off" | "sign-in" | "problem";
export function companionState(s: { enabled: boolean; auth_type: string; oauth_connected_at: string | null; last_status: string | null }): CompanionState {
  if (!s.enabled) return "off";
  if (s.auth_type === "oauth" && !s.oauth_connected_at) return "sign-in";
  if (s.last_status === "error") return "problem";
  return "ready";
}
export const COMPANION_STATE_LABEL: Record<CompanionState, string> = { ready: "Connected", off: "Switched off", "sign-in": "Needs sign-in", problem: "Connection problem" };

export function inboxAddress(origin: string, serverId: string) {
  return `${origin.replace(/\/+$/, "")}/api/public/inbox/${serverId}`;
}

/** Counts for one companion's inbox. */
export function inboxSummary(messages: ReadonlyArray<CompanionMessage>, serverId: string) {
  const mine = messages.filter((m) => m.server_id === serverId);
  const approved = mine.filter((m) => m.approved_at !== null);
  const latest = mine.reduce<string | null>((l, m) => (l === null || m.created_at > l ? m.created_at : l), null);
  return { total: mine.length, waiting: mine.length - approved.length, approved: approved.length, unread: approved.filter((m) => m.read_at === null).length, latest };
}

/** Messages still waiting for the owner, oldest first, from companions only (optionally one companion). */
export function pendingQueue<M extends CompanionMessage>(messages: ReadonlyArray<M>, companionIds: ReadonlyArray<string>, only?: string): M[] {
  const ids = only && companionIds.includes(only) ? [only] : companionIds;
  return messages
    .filter((m) => m.approved_at === null && m.server_id !== null && ids.includes(m.server_id))
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
}
