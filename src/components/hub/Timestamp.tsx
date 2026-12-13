import { useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { formatWhen } from "@/lib/when";

/**
 * Friendly time ("3 hours ago"). `exact` adds the date and time beside it;
 * `tap` makes it a button that switches between the two, for places not already inside a link.
 */
export function Timestamp({ iso, prefix, className, exact = false, tap = false }: { iso: string; prefix?: string; className?: string; exact?: boolean; tap?: boolean }) {
  const [open, setOpen] = useState(false);
  const text = `${prefix ? `${prefix} ` : ""}${exact || open ? formatWhen(iso) : formatDistanceToNow(new Date(iso), { addSuffix: true })}`;
  const time = (
    <time dateTime={iso} title={new Date(iso).toString()} className={tap ? undefined : className} suppressHydrationWarning>
      {text}
    </time>
  );
  if (!tap) return time;
  return (
    <button type="button" onClick={() => setOpen((o) => !o)} aria-label={open ? "Show friendly time" : "Show exact date and time"} className={`-my-2 inline-flex min-h-11 items-center text-left underline decoration-dotted underline-offset-4 ${className ?? ""}`}>
      {time}
    </button>
  );
}
