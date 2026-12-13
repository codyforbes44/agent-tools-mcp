import { beforeEach, describe, expect, it, vi } from "vitest";
import listInstructions from "@/lib/mcp/tools/list-instructions";
import markRead from "@/lib/mcp/tools/mark-instructions-read";

const rows = [
  { id: "held", server_id: "ani", text: "held text", created_at: "2026-12-01", read_at: null, approved_at: null },
  { id: "ok", server_id: "ani", text: "approved text", created_at: "2026-12-02", read_at: null, approved_at: "2026-12-03" },
];
const state = vi.hoisted(() => ({ updated: [] as string[] }));

vi.mock("@lovable.dev/mcp-js", () => ({ defineTool: (tool: unknown) => tool, ToolError: class extends Error {} }));
vi.mock("@/lib/mcp/agent", () => ({
  log: vi.fn(),
  resolveAgent: async () => ({
    ownerId: "owner", agent: { id: "agent", name: "Wren" },
    supabase: {
      from: (table: string) => {
        let approvedOnly = false;
        let ids: string[] | null = null;
        let updating = false;
        const result = () => {
          if (table === "agent_remote_grants") return { data: [{ server_id: "ani", allow_instructions: true, remote_servers: { name: "Ani" } }] };
          // The owner-scoped client can see every row, so the handler itself must ask for approved rows only.
          const data = rows.filter((r) => (!approvedOnly || r.approved_at !== null) && (!ids || ids.includes(r.id)));
          if (updating) state.updated.push(...data.map((r) => r.id));
          return { data };
        };
        const b = {
          select: () => b, eq: () => b, order: () => b, limit: () => b, is: () => b,
          update: () => { updating = true; return b; },
          in: (col: string, v: string[]) => { if (col === "id") ids = v; return b; },
          not: (col: string, op: string, v: unknown) => { if (col === "approved_at" && op === "is" && v === null) approvedOnly = true; return b; },
          then: (resolve: (v: ReturnType<typeof result>) => unknown) => Promise.resolve(result()).then(resolve),
        };
        return b;
      },
    },
  }),
}));

type Tool = { handler: (input: Record<string, unknown>, ctx: unknown) => Promise<{ content: Array<{ text: string }>; structuredContent: Record<string, unknown> }> };

describe("held inbox messages", () => {
  beforeEach(() => { state.updated = []; });

  it("list_instructions returns only messages the owner approved", async () => {
    const r = await (listInstructions as unknown as Tool).handler({ include_read: true }, {});
    expect((r.structuredContent["instructions"] as Array<{ id: string }>).map((i) => i.id)).toEqual(["ok"]);
    expect(r.content[0]?.text).not.toContain("held text");
  });

  it("mark_instructions_read cannot touch a held message", async () => {
    const r = await (markRead as unknown as Tool).handler({ ids: ["held", "ok"] }, {});
    expect(state.updated).toEqual(["ok"]);
    expect(r.structuredContent["marked"]).toBe(1);
  });
});
