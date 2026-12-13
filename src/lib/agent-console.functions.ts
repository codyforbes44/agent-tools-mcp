import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { loadConsoleAgent, runConsoleAgentModel, runConsoleMeta, runConsoleRemoteTool, runConsoleXai } from "./agent-console.server";

export const consoleRunRemoteTool = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ agentId: z.string().uuid(), server: z.string().min(1).max(80), tool: z.string().min(1).max(128), args: z.record(z.string(), z.unknown()) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { agent, refusal } = await loadConsoleAgent(context.supabase, data.agentId);
    if (!agent || refusal) return { ok: false, text: refusal ?? "Not allowed" };
    return runConsoleRemoteTool(context.supabase, agent, data);
  });

/** Prompt text is never logged. Counts against the agent's daily Meta cap. */
export const consoleAskMeta = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ agentId: z.string().uuid(), prompt: z.string().min(1).max(100_000) }).parse(d))
  .handler(async ({ data, context }) => {
    const { agent, refusal } = await loadConsoleAgent(context.supabase, data.agentId);
    if (!agent || refusal) return { ok: false, text: refusal ?? "Not allowed" };
    return runConsoleMeta(context.supabase, agent, data.prompt);
  });

/** Message text is never logged. Counts against the agent's daily cap, separately from Meta. */
export const consoleAskXai = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ agentId: z.string().uuid(), history: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(100_000) })).min(1).max(200) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { agent, refusal } = await loadConsoleAgent(context.supabase, data.agentId);
    if (!agent || refusal) return { ok: false, text: refusal ?? "Not allowed" };
    return runConsoleXai(context.supabase, agent, data.history);
  });

/** Chat with the agent's assigned model. Message text is never logged. */
export const consoleAskAgentModel = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ agentId: z.string().uuid(), history: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(100_000) })).min(1).max(200) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { agent, refusal } = await loadConsoleAgent(context.supabase, data.agentId);
    if (!agent || refusal) return { ok: false, text: refusal ?? "Not allowed" };
    return runConsoleAgentModel(context.supabase, agent, data.history);
  });
