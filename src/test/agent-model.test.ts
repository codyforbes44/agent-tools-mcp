import { describe, expect, it } from "vitest";
import { AGENT_MODEL_ACTIVITY_TOOLS, agentModelCapRefusal, agentModelLabel, agentModelRefusal, hostedAgentRow } from "@/lib/agent-model-rules";
import { defaultConsoleMode } from "@/lib/xai-model-rules";

const assigned = { model_provider: "deepseek", model_id: "deepseek-chat", model_secret_id: "s1" };

describe("assigned agent model rules", () => {
  it("works only when the key is granted to the agent", () => {
    expect(agentModelRefusal(assigned, { name: "DEEPSEEK_API_KEY", granted: true })).toBeNull();
    expect(agentModelRefusal(assigned, { name: "DEEPSEEK_API_KEY", granted: false })).toContain("not granted");
  });
  it("refuses when no model or no key is assigned", () => {
    expect(agentModelRefusal({ model_provider: null, model_id: null, model_secret_id: null }, null)).toContain("No model is assigned");
    expect(agentModelRefusal({ ...assigned, model_provider: "other" }, { name: "K", granted: true })).toContain("No model is assigned");
    expect(agentModelRefusal({ ...assigned, model_secret_id: null }, null)).toContain("no key");
  });
  it("never uses a protected key, even if a grant row exists", () => {
    expect(agentModelRefusal(assigned, { name: "MODEL_API_KEY", granted: true })).toContain("protected");
    expect(agentModelRefusal(assigned, { name: "xai_api_key", granted: true })).toContain("protected");
  });
  it("refuses at the daily cap and shares one count between console and dashboard", () => {
    expect(agentModelCapRefusal(49, 50)).toBeNull();
    expect(agentModelCapRefusal(50, 50)).toContain("cap reached (50 calls per UTC day)");
    expect([...AGENT_MODEL_ACTIVITY_TOOLS]).toEqual(["console: ask_agent_model", "dashboard: ask_agent_model"]);
  });
  it("creates hub-hosted agents with no access at all", () => {
    expect(hostedAgentRow("o1", "  Hub   Agent ", "abc")).toEqual({
      owner_id: "o1", name: "Hub Agent", client_id: "hosted:abc", kind: "hosted", file_access: "none", allow_meta_model: false, allow_xai_model: false, revoked: false,
    });
    expect(hostedAgentRow("o1", "   ", "abc")).toBeNull();
  });
  it("labels the model and selects it first in the console", () => {
    expect(agentModelLabel(assigned)).toBe("DeepSeek · deepseek-chat");
    expect(agentModelLabel({ model_provider: null, model_id: null, model_secret_id: null })).toBeNull();
    expect(defaultConsoleMode({ allow_meta_model: true, allow_xai_model: true, model_provider: "deepseek" }, null)).toBe("model");
  });
});
