import { useMutation, useQueryClient } from "@tanstack/react-query";
import { planLimitMessage } from "@/lib/plan-rules";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Cpu, Plus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { AgentRow } from "@/lib/hub-queries";
import { MODEL_PROVIDERS, MODEL_PROVIDER_IDS, agentModelRefusal, hostedAgentRow, isModelProvider, type ModelProvider } from "@/lib/agent-model-rules";
import { isProtectedSecret } from "@/lib/secret-rules";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export type AgentModelPatch = { model_provider: string | null; model_id: string | null; model_secret_id: string | null };

/** Owner picks the agent's model and which vault key pays for it; the key must also be granted to the agent. */
export function ModelSection({ agent, secrets, onSave }: { agent: AgentRow; secrets: { id: string; name: string }[]; onSave: (patch: AgentModelPatch) => void }) {
  const [provider, setProvider] = useState(agent.model_provider ?? "none");
  const [model, setModel] = useState(agent.model_id ?? "");
  const [secretId, setSecretId] = useState(agent.model_secret_id ?? "none");
  useEffect(() => {
    setProvider(agent.model_provider ?? "none");
    setModel(agent.model_id ?? "");
    setSecretId(agent.model_secret_id ?? "none");
  }, [agent.model_provider, agent.model_id, agent.model_secret_id]);

  const keys = secrets.filter((s) => !isProtectedSecret(s.name));
  const savedKey = secrets.find((s) => s.id === agent.model_secret_id);
  const problem = agent.model_provider
    ? agentModelRefusal(agent, savedKey ? { name: savedKey.name, granted: agent.secret_grants.some((g) => g.secret_id === savedKey.id) } : null)
    : null;
  const dirty = provider !== (agent.model_provider ?? "none") || model !== (agent.model_id ?? "") || secretId !== (agent.model_secret_id ?? "none");

  function save() {
    if (provider === "none") return onSave({ model_provider: null, model_id: null, model_secret_id: null });
    if (!model.trim()) return void toast.error("Enter a model name.");
    if (secretId === "none") return void toast.error("Choose the key this model uses.");
    onSave({ model_provider: provider, model_id: model.trim().slice(0, 100), model_secret_id: secretId });
  }

  return (
    <div className="space-y-3 rounded-md border p-3">
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><Cpu className="size-3" /> Model</p>
      <div>
        <Label htmlFor={`model-provider-${agent.id}`} className="mb-1.5 block text-xs text-muted-foreground">Provider</Label>
        <Select
          value={provider}
          onValueChange={(v) => {
            setProvider(v);
            if (isModelProvider(v)) setModel(MODEL_PROVIDERS[v].defaultModel);
          }}
        >
          <SelectTrigger id={`model-provider-${agent.id}`} className="h-10 w-full"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="none">No model</SelectItem>
            {MODEL_PROVIDER_IDS.map((p: ModelProvider) => <SelectItem key={p} value={p}>{MODEL_PROVIDERS[p].label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      {provider !== "none" && (
        <>
          <div>
            <Label htmlFor={`model-id-${agent.id}`} className="mb-1.5 block text-xs text-muted-foreground">Model name</Label>
            <Input id={`model-id-${agent.id}`} value={model} onChange={(e) => setModel(e.target.value)} className="font-mono text-base sm:text-xs" autoCapitalize="off" autoCorrect="off" spellCheck={false} />
          </div>
          <div>
            <Label htmlFor={`model-key-${agent.id}`} className="mb-1.5 block text-xs text-muted-foreground">Key (from your secrets)</Label>
            <Select value={secretId} onValueChange={setSecretId}>
              <SelectTrigger id={`model-key-${agent.id}`} className="h-10 w-full font-mono text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Choose a key</SelectItem>
                {keys.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </>
      )}
      <Button size="sm" variant="outline" className="min-h-10" disabled={!dirty} onClick={save}>Save model</Button>
      {problem && !dirty && <p role="status" className="text-xs text-destructive">{problem} Tick it under "Secrets it may read" above.</p>}
      <p className="text-xs text-muted-foreground">The key is used on the server for this agent's chat and never shown in a reply. Chat counts toward the daily cap below.</p>
    </div>
  );
}

/** Create an agent that lives in the hub and needs no outside connection. */
export function NewAgentButton() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const qc = useQueryClient();
  const navigate = useNavigate();
  const create = useMutation({
    mutationFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      const row = u.user ? hostedAgentRow(u.user.id, name, crypto.randomUUID()) : null;
      if (!row) throw new Error("Give the agent a name.");
      const { data, error } = await supabase.from("agents").insert(row).select("id").single();
      if (error) throw new Error(planLimitMessage(error) ?? "Couldn't create the agent. Try again.");
      return data.id;
    },
    onSuccess: async (id) => {
      await qc.invalidateQueries({ queryKey: ["agents"] });
      setOpen(false);
      setName("");
      toast.success("Agent created");
      void navigate({ to: "/agents/$agentId", params: { agentId: id } });
    },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <>
      <Button size="sm" className="min-h-10" onClick={() => setOpen(true)}><Plus /> New agent</Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New hub-hosted agent</DialogTitle>
            <DialogDescription>Lives in the hub and needs no outside connection. It starts with no files, secrets or servers; you choose its model on the next screen.</DialogDescription>
          </DialogHeader>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              create.mutate();
            }}
          >
            <div>
              <Label htmlFor="new-agent-name" className="mb-1.5 block text-xs text-muted-foreground">Name</Label>
              <Input id="new-agent-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoFocus className="text-base sm:text-sm" />
            </div>
            <Button type="submit" className="min-h-10 w-full" disabled={!name.trim() || create.isPending}>Create agent</Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
