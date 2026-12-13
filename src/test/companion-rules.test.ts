import { describe, expect, it } from "vitest";
import { companionState, inboxAddress, inboxSummary, isCompanion, pendingQueue, type CompanionMessage } from "@/lib/companion-rules";

const msg = (id: string, server_id: string | null, created_at: string, approved_at: string | null = null, read_at: string | null = null): CompanionMessage =>
  ({ id, server_id, text: id, created_at, approved_at, read_at });
const tools = (...names: string[]) => names.map((name) => ({ name }));

describe("companions", () => {
  it("counts a server as a companion only when it offers both ask and say", () => {
    expect(isCompanion({ kind: "mcp", tools: tools("ask", "say", "session_link_webhook") })).toBe(true);
    expect(isCompanion({ kind: "mcp", tools: tools("ask") })).toBe(false);
    expect(isCompanion({ kind: "mcp", tools: tools("list_companions", "get_conversation") })).toBe(false);
    expect(isCompanion({ kind: "rest", tools: tools("ask", "say") })).toBe(false);
  });

  it("reports the connection state", () => {
    const base = { enabled: true, auth_type: "oauth", oauth_connected_at: "2026-12-12", last_status: "ok" };
    expect(companionState(base)).toBe("ready");
    expect(companionState({ ...base, enabled: false })).toBe("off");
    expect(companionState({ ...base, oauth_connected_at: null })).toBe("sign-in");
    expect(companionState({ ...base, last_status: "error" })).toBe("problem");
  });

  it("builds the inbox address from the site address", () => {
    expect(inboxAddress("https://tah.3bi.io/", "abc")).toBe("https://tah.3bi.io/api/public/inbox/abc");
  });

  const messages = [
    msg("new", "ani", "2026-12-03"), msg("old", "ani", "2026-12-01"), msg("done", "ani", "2026-12-02", "2026-12-04"),
    msg("read", "ani", "2026-11-30", "2026-12-04", "2026-12-05"), msg("asami", "asami", "2026-12-02"),
    msg("other", "zapier", "2026-12-01"), msg("manual", null, "2026-12-01"),
  ];

  it("queues only unapproved companion messages, oldest first", () => {
    expect(pendingQueue(messages, ["ani", "asami"]).map((m) => m.id)).toEqual(["old", "asami", "new"]);
  });

  it("narrows the queue to one companion and ignores an unknown one", () => {
    expect(pendingQueue(messages, ["ani", "asami"], "asami").map((m) => m.id)).toEqual(["asami"]);
    expect(pendingQueue(messages, ["ani", "asami"], "zapier").map((m) => m.id)).toEqual(["old", "asami", "new"]);
  });

  it("summarises one inbox", () => {
    expect(inboxSummary(messages, "ani")).toEqual({ total: 4, waiting: 2, approved: 2, unread: 1, latest: "2026-12-03" });
    expect(inboxSummary(messages, "nobody")).toEqual({ total: 0, waiting: 0, approved: 0, unread: 0, latest: null });
  });
});
