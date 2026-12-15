import { Check, Minus } from "lucide-react";
import { planFeatures, type PlanId } from "@/lib/plan-rules";
import { cn } from "@/lib/utils";

/** A plan's features; what the plan lacks is shown muted with a dash, never with a tick. */
export function PlanFeatureList({ plan, className, publicView = false }: { plan: PlanId; className?: string; publicView?: boolean }) {
  return (
    <ul className={cn("space-y-2 text-sm", className)}>
      {planFeatures(plan).map((f) => (
        <li key={f.text} className={cn("grid grid-cols-[auto_minmax(0,1fr)] items-start gap-2", !f.included && "text-muted-foreground")}>
          {f.included ? <Check className="mt-0.5 size-4 text-primary" aria-hidden="true" /> : <Minus className="mt-0.5 size-4" aria-hidden="true" />}
          <span>{!f.included && <span className="sr-only">Not included: </span>}{publicView ? f.text.replace(/companions or services/gi, "services") : f.text}</span>
        </li>
      ))}
    </ul>
  );
}
