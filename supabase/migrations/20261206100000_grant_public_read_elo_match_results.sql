-- elo_match_results is public historical match metadata. Its RLS policy already
-- permits public SELECT; grant the anon role the SQL privilege required to
-- reach that policy through the Supabase Data API.
GRANT SELECT ON TABLE public.elo_match_results TO anon;
GRANT SELECT ON TABLE public.elo_match_results TO authenticated;
