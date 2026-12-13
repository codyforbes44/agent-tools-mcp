import { cn } from "@/lib/utils";

/** The Wardcove mark: a sheltered cove with a keyhole. public/favicon.svg mirrors it. */
export function WardcoveMark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex size-9 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground shadow-glow", className)}>
      <svg viewBox="0 0 32 32" className="size-[62%]" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" aria-hidden="true">
        <path d="M9.5 8.5a10.5 10.5 0 1 0 13 0" />
        <circle cx="16" cy="14.5" r="2.6" fill="currentColor" stroke="none" />
        <path d="M16 16.5v5" />
      </svg>
    </span>
  );
}
