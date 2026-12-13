CREATE TABLE public.waitlist_signups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  name text,
  audience text NOT NULL DEFAULT 'personal',
  plan_interest text NOT NULL DEFAULT 'undecided',
  note text,
  suspected_bot boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX waitlist_signups_email_key ON public.waitlist_signups (lower(email));
CREATE INDEX waitlist_signups_created_idx ON public.waitlist_signups (created_at DESC);
GRANT SELECT, DELETE ON public.waitlist_signups TO authenticated;
GRANT ALL ON public.waitlist_signups TO service_role;
ALTER TABLE public.waitlist_signups ENABLE ROW LEVEL SECURITY;
CREATE POLICY "owner reads waitlist" ON public.waitlist_signups FOR SELECT TO authenticated USING ((select public.is_owner()));
CREATE POLICY "owner deletes waitlist" ON public.waitlist_signups FOR DELETE TO authenticated USING ((select public.is_owner()));