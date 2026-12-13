import { createServerFn } from "@tanstack/react-start";
import { isDuplicateSignup, shouldEmailOwner, waitlistInput, audienceLabel, planLabel } from "./waitlist-rules";

/** Public: anyone may join the waitlist. Stores one row per email and returns no data. */
export const joinWaitlist = createServerFn({ method: "POST" })
  .inputValidator((d) => waitlistInput.parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const id = crypto.randomUUID();
    const since = new Date(Date.now() - 3600_000).toISOString();
    const { count } = await supabaseAdmin.from("waitlist_signups").select("id", { count: "exact", head: true }).gte("created_at", since);
    const { error } = await supabaseAdmin.from("waitlist_signups").insert({
      id,
      email: data.email,
      name: data.name || null,
      audience: data.audience,
      plan_interest: data.plan,
      note: data.note || null,
      suspected_bot: data.trap !== "",
    });
    if (error) {
      if (isDuplicateSignup(error.code)) return { ok: true as const };
      console.error("waitlist insert failed", error.code);
      return { ok: false as const };
    }
    if (!shouldEmailOwner({ trap: data.trap, signupsLastHour: count ?? 0 })) return { ok: true as const };
    const { notifyOwner } = await import("@lovable.dev/email-js");
    const apiKey = process.env["LOVABLE_API_KEY"];
    if (apiKey) {
      await notifyOwner(
        {
          subject: "New Wardcove waitlist sign-up",
          text: `Email: ${data.email}\nName: ${data.name || "(not given)"}\nFor: ${audienceLabel(data.audience)}\nPlan: ${planLabel(data.plan)}\n\n${data.note || "(no note)"}`,
          replyTo: data.email,
        },
        { apiKey, idempotencyKey: `waitlist-${id}` },
      );
    }
    return { ok: true as const };
  });
