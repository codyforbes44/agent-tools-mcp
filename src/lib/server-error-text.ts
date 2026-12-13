/** A failed connection check in the owner's words; the raw text stays available as a tooltip. */
export function plainServerError(raw: string | null | undefined): string {
  const e = (raw ?? "").toLowerCase();
  if (!e) return "The last check failed.";
  if (/401|403|unauthori[sz]ed|forbidden|sign-in|invalid[_ ]token|expired/.test(e)) return "Sign-in was refused or has expired. Sign in again or check the key.";
  if (/404|not found/.test(e)) return "The address answered, but nothing was found there. Check the address.";
  if (/timed? ?out|timeout|aborted/.test(e)) return "It took too long to answer.";
  if (/fetch failed|enotfound|econnrefused|network|dns|unreachable|certificate|tls/.test(e)) return "The address couldn't be reached.";
  if (/5\d\d|server error|bad gateway|unavailable/.test(e)) return "The service reported a problem on its side.";
  return "The last check failed.";
}
