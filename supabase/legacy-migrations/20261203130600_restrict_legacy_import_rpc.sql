-- Restrict the legacy implementation RPC. It is called internally by the validated, admin-gated wrapper.
REVOKE ALL ON FUNCTION public.import_tabs_season(text, jsonb) FROM PUBLIC, anon, authenticated;
