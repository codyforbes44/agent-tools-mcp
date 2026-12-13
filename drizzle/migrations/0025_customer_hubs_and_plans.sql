-- Accounts
CREATE TABLE public.hub_accounts (
  user_id uuid PRIMARY KEY,
  plan text NOT NULL DEFAULT 'free' CHECK (plan IN ('free','personal','pro')),
  is_admin boolean NOT NULL DEFAULT false,
  plan_changed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO public.hub_accounts (user_id, plan, is_admin) SELECT user_id, 'pro', true FROM public.app_owner;
GRANT SELECT ON public.hub_accounts TO authenticated;
GRANT ALL ON public.hub_accounts TO service_role;
ALTER TABLE public.hub_accounts ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_admin() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT EXISTS (SELECT 1 FROM public.app_owner WHERE user_id = auth.uid());
$$;
REVOKE EXECUTE ON FUNCTION public.is_admin() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated, service_role;

CREATE POLICY "account holder reads own account" ON public.hub_accounts FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR (select public.is_admin()));

-- A Hub owner is now anyone with an account (each policy still also requires owner_id = auth.uid()).
CREATE OR REPLACE FUNCTION public.is_owner() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT EXISTS (SELECT 1 FROM public.hub_accounts WHERE user_id = auth.uid());
$$;

CREATE OR REPLACE FUNCTION public.my_agent_id() RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT a.id FROM public.agents a JOIN public.hub_accounts o ON o.user_id = a.owner_id
  WHERE a.user_id = auth.uid() AND NOT a.revoked LIMIT 1 $$;

-- Plan limits (NULL = unlimited). Mirrors src/lib/plan-rules.ts.
CREATE OR REPLACE FUNCTION public.plan_limits(_plan text)
RETURNS TABLE (max_agents int, max_servers int, api_keys boolean, voice_minutes int, history_days int)
LANGUAGE sql IMMUTABLE SET search_path TO 'public' AS $$
  SELECT t.max_agents, t.max_servers, t.api_keys, t.voice_minutes, t.history_days FROM (VALUES
    ('free', 2, 0, false, 0, 7),
    ('personal', 10, 3, false, 60, 90),
    ('pro', NULL::int, NULL::int, true, 300, 365)
  ) AS t(plan, max_agents, max_servers, api_keys, voice_minutes, history_days)
  WHERE t.plan = _plan
$$;

CREATE OR REPLACE FUNCTION public.account_limits(_owner uuid)
RETURNS TABLE (plan text, is_admin boolean, max_agents int, max_servers int, api_keys boolean, voice_minutes int, history_days int)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT h.plan, h.is_admin,
    CASE WHEN h.is_admin THEN NULL ELSE l.max_agents END,
    CASE WHEN h.is_admin THEN NULL ELSE l.max_servers END,
    h.is_admin OR l.api_keys,
    CASE WHEN h.is_admin THEN NULL ELSE l.voice_minutes END,
    CASE WHEN h.is_admin THEN NULL ELSE l.history_days END
  FROM public.hub_accounts h, public.plan_limits(h.plan) l WHERE h.user_id = _owner
$$;
REVOKE EXECUTE ON FUNCTION public.account_limits(uuid) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.account_limits(uuid) TO service_role;

-- Agents: active-agent cap, and the operator's paid model keys stay with the admin.
CREATE OR REPLACE FUNCTION public.enforce_agent_plan() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE lim record; active int;
BEGIN
  SELECT * INTO lim FROM public.account_limits(NEW.owner_id);
  IF NOT FOUND THEN RAISE EXCEPTION 'PLAN_LIMIT: this account has no Hub'; END IF;
  IF (NEW.allow_meta_model OR NEW.allow_xai_model) AND NOT lim.is_admin THEN
    RAISE EXCEPTION 'PLAN_LIMIT: this model is not available on your plan';
  END IF;
  IF NOT NEW.revoked AND (TG_OP = 'INSERT' OR OLD.revoked) AND lim.max_agents IS NOT NULL THEN
    SELECT count(*) INTO active FROM public.agents WHERE owner_id = NEW.owner_id AND NOT revoked AND id <> NEW.id;
    IF active >= lim.max_agents THEN
      RAISE EXCEPTION 'PLAN_LIMIT: your plan allows % active agents', lim.max_agents;
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER agents_enforce_plan BEFORE INSERT OR UPDATE OF revoked, allow_meta_model, allow_xai_model, owner_id ON public.agents
  FOR EACH ROW EXECUTE FUNCTION public.enforce_agent_plan();

CREATE OR REPLACE FUNCTION public.enforce_server_plan() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE lim record; n int;
BEGIN
  SELECT * INTO lim FROM public.account_limits(NEW.owner_id);
  IF NOT FOUND THEN RAISE EXCEPTION 'PLAN_LIMIT: this account has no Hub'; END IF;
  IF lim.max_servers IS NOT NULL THEN
    SELECT count(*) INTO n FROM public.remote_servers WHERE owner_id = NEW.owner_id;
    IF n >= lim.max_servers THEN
      RAISE EXCEPTION 'PLAN_LIMIT: your plan allows % connected services', lim.max_servers;
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER remote_servers_enforce_plan BEFORE INSERT ON public.remote_servers
  FOR EACH ROW EXECUTE FUNCTION public.enforce_server_plan();

CREATE OR REPLACE FUNCTION public.enforce_api_key_plan() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE lim record;
BEGIN
  SELECT * INTO lim FROM public.account_limits(NEW.owner_id);
  IF NOT FOUND OR NOT lim.api_keys THEN RAISE EXCEPTION 'PLAN_LIMIT: keys for scripts need the Pro plan'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER hub_api_keys_enforce_plan BEFORE INSERT ON public.hub_api_keys
  FOR EACH ROW EXECUTE FUNCTION public.enforce_api_key_plan();

-- Activity history window by plan.
CREATE OR REPLACE FUNCTION public.my_history_start() RETURNS timestamptz
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT CASE WHEN l.history_days IS NULL THEN '-infinity'::timestamptz ELSE now() - make_interval(days => l.history_days) END
  FROM public.account_limits(auth.uid()) l
$$;
REVOKE EXECUTE ON FUNCTION public.my_history_start() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.my_history_start() TO authenticated, service_role;
ALTER POLICY "owner reads activity" ON public.activity_log
  USING (owner_id = (select auth.uid()) AND (select public.is_owner()) AND created_at >= (select public.my_history_start()));

-- Admin-only records.
ALTER POLICY "owner reads waitlist" ON public.waitlist_signups USING ((select public.is_admin()));
ALTER POLICY "owner deletes waitlist" ON public.waitlist_signups USING ((select public.is_admin()));
ALTER POLICY "owner reads auth failures" ON public.mcp_auth_failures USING ((select public.is_admin()));
ALTER POLICY "owner clears auth failures" ON public.mcp_auth_failures USING ((select public.is_admin()));

-- Invitations from the waitlist.
ALTER TABLE public.waitlist_signups
  ADD COLUMN invited_at timestamptz,
  ADD COLUMN invited_plan text CHECK (invited_plan IN ('free','personal','pro')),
  ADD COLUMN invite_code_hash text,
  ADD COLUMN claimed_by uuid,
  ADD COLUMN claimed_at timestamptz;
CREATE UNIQUE INDEX waitlist_signups_invite_code_key ON public.waitlist_signups (invite_code_hash) WHERE invite_code_hash IS NOT NULL;

CREATE OR REPLACE FUNCTION public.admin_invite_signup(_signup uuid, _plan text, _code_hash text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Only the admin can invite'; END IF;
  IF _plan NOT IN ('free','personal','pro') OR _code_hash !~ '^[0-9a-f]{64}$' THEN RAISE EXCEPTION 'Invalid invitation'; END IF;
  UPDATE public.waitlist_signups SET invited_at = now(), invited_plan = _plan, invite_code_hash = _code_hash
  WHERE id = _signup AND claimed_by IS NULL;
  IF NOT FOUND THEN RAISE EXCEPTION 'That sign-up was not found or already has a Hub'; END IF;
END $$;
REVOKE EXECUTE ON FUNCTION public.admin_invite_signup(uuid, text, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_invite_signup(uuid, text, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.create_my_hub(_code text) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE uid uuid := auth.uid(); inv record;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'Sign in first'; END IF;
  IF EXISTS (SELECT 1 FROM public.hub_accounts WHERE user_id = uid) THEN RETURN 'exists'; END IF;
  IF EXISTS (SELECT 1 FROM public.agents WHERE user_id = uid) THEN RAISE EXCEPTION 'Agent accounts cannot open a Hub'; END IF;
  IF _code IS NULL OR length(_code) < 20 OR length(_code) > 200 THEN RAISE EXCEPTION 'That invitation code is not valid'; END IF;
  SELECT id, invited_plan INTO inv FROM public.waitlist_signups
  WHERE invite_code_hash = encode(sha256(convert_to(_code, 'UTF8')), 'hex') AND claimed_by IS NULL AND invited_at IS NOT NULL
  FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'That invitation code is not valid'; END IF;
  INSERT INTO public.hub_accounts (user_id, plan) VALUES (uid, coalesce(inv.invited_plan, 'free'));
  UPDATE public.waitlist_signups SET claimed_by = uid, claimed_at = now(), invite_code_hash = NULL WHERE id = inv.id;
  RETURN 'created';
END $$;
REVOKE EXECUTE ON FUNCTION public.create_my_hub(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.create_my_hub(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_set_plan(_user uuid, _plan text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Only the admin can change plans'; END IF;
  IF _plan NOT IN ('free','personal','pro') THEN RAISE EXCEPTION 'Unknown plan'; END IF;
  UPDATE public.hub_accounts SET plan = _plan, plan_changed_at = now() WHERE user_id = _user AND NOT is_admin;
  IF NOT FOUND THEN RAISE EXCEPTION 'Account not found'; END IF;
END $$;
REVOKE EXECUTE ON FUNCTION public.admin_set_plan(uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_plan(uuid, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_list_accounts()
RETURNS TABLE (user_id uuid, email text, plan text, is_admin boolean, created_at timestamptz, active_agents bigint)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Only the admin can list accounts'; END IF;
  RETURN QUERY
    SELECT h.user_id, u.email::text, h.plan, h.is_admin, h.created_at,
      (SELECT count(*) FROM public.agents a WHERE a.owner_id = h.user_id AND NOT a.revoked)
    FROM public.hub_accounts h JOIN auth.users u ON u.id = h.user_id ORDER BY h.created_at DESC;
END $$;
REVOKE EXECUTE ON FUNCTION public.admin_list_accounts() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_list_accounts() TO authenticated;

-- Whether the caller's Hub (their own, or the one their agent account acts for) belongs to the admin.
CREATE OR REPLACE FUNCTION public.my_hub_is_admin() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT EXISTS (SELECT 1 FROM public.app_owner o WHERE o.user_id = auth.uid() OR o.user_id = public.agent_owner_id());
$$;
REVOKE EXECUTE ON FUNCTION public.my_hub_is_admin() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.my_hub_is_admin() TO authenticated, service_role;

-- Voice minutes.
CREATE TABLE public.voice_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL,
  agent_id uuid REFERENCES public.agents(id) ON DELETE SET NULL,
  started_at timestamptz NOT NULL DEFAULT now(),
  seconds integer
);
CREATE INDEX voice_sessions_owner_idx ON public.voice_sessions (owner_id, started_at DESC);
CREATE INDEX voice_sessions_agent_idx ON public.voice_sessions (agent_id);
GRANT SELECT ON public.voice_sessions TO authenticated;
GRANT ALL ON public.voice_sessions TO service_role;
ALTER TABLE public.voice_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "owner reads own voice sessions" ON public.voice_sessions FOR SELECT TO authenticated
  USING (owner_id = (select auth.uid()) AND (select public.is_owner()));

-- Seconds used this UTC month; an unfinished call counts its elapsed time, up to one hour.
CREATE OR REPLACE FUNCTION public.voice_seconds_used(_owner uuid) RETURNS integer
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT coalesce(sum(coalesce(v.seconds, least(3600, greatest(0, extract(epoch FROM now() - v.started_at)::int)))), 0)::int
  FROM public.voice_sessions v
  WHERE v.owner_id = _owner AND v.started_at >= date_trunc('month', now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC'
$$;
REVOKE EXECUTE ON FUNCTION public.voice_seconds_used(uuid) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.voice_seconds_used(uuid) TO service_role;

-- What the signed-in account holder may use and has used.
CREATE OR REPLACE FUNCTION public.my_plan_usage()
RETURNS TABLE (plan text, is_admin boolean, max_agents int, max_servers int, api_keys boolean, voice_minutes int, history_days int,
               active_agents int, servers int, voice_seconds_used int)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT l.plan, l.is_admin, l.max_agents, l.max_servers, l.api_keys, l.voice_minutes, l.history_days,
    (SELECT count(*)::int FROM public.agents a WHERE a.owner_id = auth.uid() AND NOT a.revoked),
    (SELECT count(*)::int FROM public.remote_servers s WHERE s.owner_id = auth.uid()),
    public.voice_seconds_used(auth.uid())
  FROM public.account_limits(auth.uid()) l
$$;
REVOKE EXECUTE ON FUNCTION public.my_plan_usage() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.my_plan_usage() TO authenticated;