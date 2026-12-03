-- Add explicit match outcome and advancement fields.
-- This migration was applied to the hosted Supabase project on 2026-12-03.
-- Keep winner_unit_id temporarily for backward compatibility with the existing
-- CSV import RPC and application code; it can be removed in a later migration.

ALTER TABLE public.matches
  ADD COLUMN result smallint,
  ADD COLUMN pass_id integer;

-- Backfill the explicit result from the existing match score and preserve the
-- existing advancement winner in pass_id.
UPDATE public.matches
SET
  result = CASE
    WHEN win_a > win_b THEN 0
    WHEN win_a = win_b THEN 1
    ELSE 2
  END,
  pass_id = winner_unit_id;

ALTER TABLE public.matches
  ADD CONSTRAINT matches_result_check
    CHECK (result IS NULL OR result IN (0, 1, 2)),
  ADD CONSTRAINT matches_pass_id_fkey
    FOREIGN KEY (pass_id) REFERENCES public.units(id),
  ADD CONSTRAINT matches_pass_id_participant_check
    CHECK (pass_id IS NULL OR pass_id IN (unit_a_id, unit_b_id));

COMMENT ON COLUMN public.matches.result IS
  'Match result: 0 = Unit A wins, 1 = draw, 2 = Unit B wins.';
COMMENT ON COLUMN public.matches.pass_id IS
  'Unit ID that advances from the match, or NULL when no unit advances. If set, must be one of the two participants.';
