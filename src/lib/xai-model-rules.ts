// Pure rules for xAI console text chat (dependency-free for tests).
import { utcDayStart } from "./meta-model-rules";

export const XAI_MODEL = "grok-4.7";
/** Owner console and the agent's own dashboard share one daily count. */
export const XAI_ACTIVITY_TOOLS = ["console: ask_xai_model", "dashboard: ask_xai_model"] as const;
export const XAI_HISTORY_TURNS = 20;
export const XAI_TURN_CHARS = 8_000;
export { utcDayStart };

export type XaiTurn = { role: "user" | "assistant"; content: string };

export function xaiRefusal(agent: { allow_xai_model: boolean }) {
  return agent.allow_xai_model ? null : "xAI chat is not allowed for this agent.";
}

export function xaiDailyCapRefusal(used: number, cap: number) {
  return used >= cap ? `Daily xAI chat cap reached (${cap} calls per UTC day). Ask the owner to raise the cap or try again tomorrow.` : null;
}

/** Keep the newest turns, each capped in length, so a long thread can't grow the request without bound. */
export function trimXaiHistory(history: XaiTurn[]): XaiTurn[] {
  return history
    .filter((t) => t.content.trim())
    .slice(-XAI_HISTORY_TURNS)
    .map((t) => ({ role: t.role, content: t.content.slice(0, XAI_TURN_CHARS) }));
}

export function xaiSystemPrompt(agentName: string) {
  return `You are ${agentName.slice(0, 80)}, an AI agent registered in the owner's Trusted Agent Resource Hub. You are chatting by text in the hub, either with the hub owner in the agent console or with the person signed in to this agent's own dashboard. In this chat you cannot read files, secrets or run tools; say so plainly if asked to. Be concise and helpful.`;
}

type Choice = { message?: { content?: unknown } };
/** Reply text from a chat-completions body. */
export function xaiText(body: { choices?: Choice[] }) {
  const c = body.choices?.[0]?.message?.content;
  return typeof c === "string" ? c : "";
}

/** Which console action is selected first: the assigned model, Meta, then xAI, then the first granted tool. */
export function defaultConsoleMode(agent: { allow_meta_model: boolean; allow_xai_model: boolean; model_provider?: string | null } | undefined, firstTool: string | null) {
  if (agent?.model_provider) return "model";
  if (agent?.allow_meta_model) return "meta";
  if (agent?.allow_xai_model) return "xai";
  return firstTool ? `tool:${firstTool}` : "meta";
}
