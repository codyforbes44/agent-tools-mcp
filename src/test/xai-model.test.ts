import { describe, expect, it } from "vitest";
import { XAI_ACTIVITY_TOOLS, defaultConsoleMode, trimXaiHistory, xaiDailyCapRefusal, xaiRefusal, xaiText, XAI_HISTORY_TURNS, XAI_TURN_CHARS } from "@/lib/xai-model-rules";
import { isProtectedSecret } from "@/lib/secret-rules";

describe("xAI console chat rules", () => {
  it("refuses agents without the xAI switch", () => {
    expect(xaiRefusal({ allow_xai_model: false })).toMatch(/not allowed/);
    expect(xaiRefusal({ allow_xai_model: true })).toBeNull();
  });
  it("refuses at the daily cap and allows the call before it", () => {
    expect(xaiDailyCapRefusal(49, 50)).toBeNull();
    expect(xaiDailyCapRefusal(50, 50)).toContain("Daily xAI chat cap reached (50 calls per UTC day)");
    expect(xaiDailyCapRefusal(0, 0)).toContain("cap reached");
  });
  it("counts console and dashboard chats toward one daily limit", () => {
    expect([...XAI_ACTIVITY_TOOLS]).toEqual(["console: ask_xai_model", "dashboard: ask_xai_model"]);
  });
  it("never shares the xAI key with agents", () => {
    expect(isProtectedSecret("XAI_API_KEY")).toBe(true);
    expect(isProtectedSecret(" xai_api_key ")).toBe(true);
  });
  it("selects xAI when it is the agent's only action", () => {
    expect(defaultConsoleMode({ allow_meta_model: false, allow_xai_model: true }, null)).toBe("xai");
    expect(defaultConsoleMode({ allow_meta_model: true, allow_xai_model: true }, null)).toBe("meta");
    expect(defaultConsoleMode({ allow_meta_model: false, allow_xai_model: false }, "Ani/ask")).toBe("tool:Ani/ask");
  });
  it("keeps only the newest turns and caps their length", () => {
    const turns = Array.from({ length: 30 }, (_, i) => ({ role: "user" as const, content: `m${i}` }));
    const out = trimXaiHistory([...turns, { role: "assistant", content: "x".repeat(XAI_TURN_CHARS + 5) }, { role: "user", content: "  " }]);
    expect(out).toHaveLength(XAI_HISTORY_TURNS);
    expect(out.at(-1)?.content).toHaveLength(XAI_TURN_CHARS);
    expect(out[0]?.content).toBe("m11");
  });
  it("reads reply text from a chat-completions body", () => {
    expect(xaiText({ choices: [{ message: { content: "Hello" } }] })).toBe("Hello");
    expect(xaiText({})).toBe("");
  });
});
