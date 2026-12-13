import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { CopyCallLink } from "@/components/console/CopyCallLink";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowLeft, MessagesSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AgentAvatar } from "@/components/hub/AgentAvatar";
import { agentsQuery, remoteServersQuery, secretsQuery, snowCampaignQuery } from "@/lib/hub-queries";
import { isSnowAgent } from "@/lib/snow-campaign";
import { MarkdownContent } from "@/components/hub/MarkdownContent";
import { Section } from "@/components/hub/blocks";
import { pageHead } from "@/lib/head";
import { AgentCard, useAgentActions } from "@/components/hub/AgentEditor";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/_authenticated/agents_/$agentId")({
  loader: async ({ context, params }) => {
    const [agents] = await Promise.all([
      context.queryClient.ensureQueryData(agentsQuery),
      context.queryClient.ensureQueryData(secretsQuery),
      context.queryClient.ensureQueryData(remoteServersQuery),
    ]);
    const agent = agents.find((a) => a.id === params.agentId);
    if (!agent) throw notFound();
    if (isSnowAgent(agent.name)) {
      await context.queryClient.ensureQueryData(snowCampaignQuery(agent.id, agent.name));
    }
    return { name: agent.name };
  },
  head: ({ loaderData }) => pageHead(loaderData ? `${loaderData.name} · Agents` : "Agent", "Permissions for one agent."),
  notFoundComponent: () => (
    <div className="py-16 text-center">
      <p className="text-sm text-muted-foreground">This agent no longer exists.</p>
      <Link to="/agents" className="mt-3 inline-block text-sm text-primary">Back to agents</Link>
    </div>
  ),
  errorComponent: ({ error }) => <p className="py-16 text-center text-sm text-destructive">{error instanceof Error ? error.message : "Couldn't load this agent."}</p>,
  component: AgentDetail,
});

function AgentDetail() {
  const { agentId } = Route.useParams();
  const { data: agents } = useSuspenseQuery(agentsQuery);
  const { data: secrets } = useSuspenseQuery(secretsQuery);
  const { data: remoteServers } = useSuspenseQuery(remoteServersQuery);
  const a = useAgentActions();
  const navigate = useNavigate();
  const [deleting, setDeleting] = useState(false);
  const agent = agents.find((x) => x.id === agentId);
  if (!agent) return null;

  return (
    <>
      <Link to="/agents" className="mb-2 inline-flex min-h-11 items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> All agents
      </Link>
      <div className="mx-auto max-w-2xl">
        <AgentCard
          agent={agent}
          secrets={secrets.map((s) => ({ id: s.id, name: s.name }))}
          onUpdate={(patch) => a.update.mutate({ id: agent.id, patch })}
          onGrant={(secretId, on) => a.grant.mutate({ agentId: agent.id, secretId, on })}
          remoteServers={remoteServers}
          onRemoteGrant={(serverId, allowed) => a.remoteGrant.mutate({ agentId: agent.id, serverId, allowed })}
          onRemoteFiles={(serverId, on) => a.remoteFiles.mutate({ agentId: agent.id, serverId, on })}
          onRemoteInstructions={(serverId, on) => a.remoteInstr.mutate({ agentId: agent.id, serverId, on })}
          onDelete={() => setDeleting(true)}
          lead={<AgentAvatar agent={agent} size="lg" />}
          actions={
            <>
              <Button asChild size="sm" className="min-h-11">
                <Link to="/agents/$agentId/console" params={{ agentId: agent.id }}><MessagesSquare /> Open console</Link>
              </Button>
              {!agent.revoked && <CopyCallLink agentId={agent.id} />}
              <p className="basis-full text-xs text-muted-foreground">Talk to this agent and run the tools you granted it.{!agent.revoked && " The call link works only with your sign-in or this agent's own."}</p>
            </>
          }
        />
        {isSnowAgent(agent.name) && <SnowCampaignPanel agentId={agent.id} agentName={agent.name} />}
      </div>
      <AlertDialog open={deleting} onOpenChange={setDeleting}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {agent.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              Its permissions are erased. If the client connects again it reappears as a new agent with no access to your files. Use Revoke to block it for good.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => a.remove.mutate(agent.id, { onSuccess: () => navigate({ to: "/agents" }) })}>Remove</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function SnowCampaignPanel({ agentId, agentName }: { agentId: string; agentName: string }) {
  const { data: markdown } = useSuspenseQuery(snowCampaignQuery(agentId, agentName));
  if (!markdown) return null;
  return (
    <Section title="Woody Ford Campaigns" className="mt-4">
      <MarkdownContent>{markdown}</MarkdownContent>
    </Section>
  );
}
