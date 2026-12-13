// Pure rules for a per-agent assigned model (dependency-free for tests).
import { isProtectedSecret } from "./secret-rules";

export const MODEL_PROVIDERS = {
  deepseek: { label: "DeepSeek", url: "https://api.deepseek.com/chat/completions", defaultModel: "deepseek-chat" },
  xai: { label: "xAI", url: "https://api.x.ai/v1/chat/completions", defaultModel: "grok-4.7" },
  gemini: { label: "Gemini", url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", defaultModel: "gemini-3.8-flash" },
} as const;
export type ModelProvider = keyof typeof MODEL_PROVIDERS;
export const MODEL_PROVIDER_IDS = Object.keys(MODEL_PROVIDERS) as ModelProvider[];

export function isModelProvider(v: unknown): v is ModelProvider {
  return typeof v === "string" && v in MODEL_PROVIDERS;
}

/** Owner console and the agent's own dashboard share one daily count. */
export const AGENT_MODEL_ACTIVITY_TOOLS = ["console: ask_agent_model", "dashboard: ask_agent_model"] as const;

export type AgentModel = { model_provider: string | null; model_id: string | null; model_secret_id: string | null };

/** The assigned model works only with a provider, a model name and a non-protected key that is granted to this agent. */
export function agentModelRefusal(agent: AgentModel, key: { name: string; granted: boolean } | null) {
  if (!isModelProvider(agent.model_provider) || !agent.model_id?.trim()) return "No model is assigned to this agent.";
  if (!agent.model_secret_id || !key) return "This agent's model has no key. The owner must choose one on the agent's page.";
  if (isProtectedSecret(key.name)) return "This key is protected and can't be used as an agent's model key.";
  if (!key.granted) return `The model's key (${key.name}) is not granted to this agent.`;
  return null;
}

export function agentModelCapRefusal(used: number, cap: number) {
  return used >= cap ? `Daily model chat cap reached (${cap} calls per UTC day). Ask the owner to raise the cap or try again tomorrow.` : null;
}

export function agentModelLabel(agent: AgentModel) {
  return isModelProvider(agent.model_provider) && agent.model_id ? `${MODEL_PROVIDERS[agent.model_provider].label} · ${agent.model_id}` : null;
}

/** A hub-hosted agent starts with nothing: no files, no Meta, no model. The client id only fills the required unique column. */
export function hostedAgentRow(ownerId: string, name: string, uuid: string) {
  const clean = name.trim().replace(/\s+/g, " ").slice(0, 60);
  if (!clean) return null;
  return { owner_id: ownerId, name: clean, client_id: `hosted:${uuid}`, kind: "hosted", file_access: "none", allow_meta_model: false, allow_xai_model: false, revoked: false };
}
