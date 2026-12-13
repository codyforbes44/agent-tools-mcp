import { cn } from "@/lib/utils";

/** Shield outline with a harbor mouth at the top and one dot sheltered inside. public/favicon.svg mirrors it. */
export const WARDCOVE_SHIELD_PATH =
  "M12 5.5H8.5a3 3 0 0 0-3 3V15c0 3.4 1.5 5.8 4.1 8L16 28l6.4-5c2.6-2.2 4.1-4.6 4.1-8V8.5a3 3 0 0 0-3-3H20";

export function WardcoveMark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex size-9 shrink-0 items-center justify-center text-primary", className)}>
      <svg viewBox="0 0 32 32" className="size-full" fill="none" stroke="currentColor" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={WARDCOVE_SHIELD_PATH} />
        <circle cx="16" cy="14" r="2.7" fill="currentColor" stroke="none" />
      </svg>
    </span>
  );
}
