REVOKE EXECUTE ON FUNCTION public.enforce_agent_plan() FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.enforce_server_plan() FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.enforce_api_key_plan() FROM public, anon, authenticated;