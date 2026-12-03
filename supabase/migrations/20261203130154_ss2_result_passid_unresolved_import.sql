-- Synced from Supabase migration 20261203130154_ss2_result_passid_unresolved_import.
-- Adds a separate store for rows without both Unit IDs, upgrades the validated
-- importer to accept Result/PassID and all four Match statuses, and excludes
-- Continue from Elo. winner_unit_id remains as a compatibility field.

CREATE TABLE IF NOT EXISTS public.unresolved_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  import_id uuid NOT NULL REFERENCES public.csv_imports(id) ON DELETE CASCADE,
  season_id uuid NOT NULL REFERENCES public.seasons(id) ON DELETE CASCADE,
  round_number smallint NOT NULL CHECK (round_number BETWEEN 1 AND 4),
  source_row integer NOT NULL CHECK (source_row > 0),
  reason text NOT NULL,
  raw_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (import_id, round_number, source_row)
);
CREATE INDEX IF NOT EXISTS unresolved_records_season_round_idx
  ON public.unresolved_records(season_id, round_number, source_row);
ALTER TABLE public.unresolved_records ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.unresolved_records FROM anon, authenticated;
GRANT SELECT ON public.unresolved_records TO authenticated;
CREATE POLICY "Authenticated read unresolved records"
  ON public.unresolved_records FOR SELECT TO authenticated USING (true);

CREATE OR REPLACE FUNCTION public.import_tabs_season_validated(p_file_name text, p_rows jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_round jsonb; v_match jsonb; v_unresolved jsonb;
  v_round_number integer; v_unit_a integer; v_unit_b integer;
  v_win_a integer; v_draw integer; v_win_b integer;
  v_result smallint; v_pass_id integer; v_status text;
  v_legacy_matches jsonb; v_legacy_rows jsonb := '[]'::jsonb;
  v_legacy_match jsonb; v_import_result jsonb;
  v_season_id uuid; v_import_id uuid; v_round_id uuid;
  v_match_count integer; v_pair_count integer; v_unit_count integer;
  v_total integer := 0; v_unresolved_count integer := 0;
BEGIN
  IF auth.uid() IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'
  ) THEN
    RAISE EXCEPTION 'Only administrators can import a Season' USING ERRCODE = '42501';
  END IF;
  IF p_file_name IS NULL OR length(trim(p_file_name)) = 0 THEN
    RAISE EXCEPTION 'CSV file name is required';
  END IF;
  IF jsonb_typeof(p_rows) <> 'array' OR jsonb_array_length(p_rows) <> 4 THEN
    RAISE EXCEPTION 'CSV must contain exactly four Round blocks';
  END IF;
  IF EXISTS (SELECT 1 FROM public.csv_imports WHERE lower(file_name) = lower(trim(p_file_name))) THEN
    RAISE EXCEPTION 'This CSV file name has already been imported';
  END IF;

  FOR v_round_number IN 1..4 LOOP
    v_round := p_rows -> (v_round_number - 1);
    IF jsonb_typeof(coalesce(v_round -> 'matches','[]'::jsonb)) <> 'array'
       OR jsonb_typeof(coalesce(v_round -> 'unresolved_records','[]'::jsonb)) <> 'array' THEN
      RAISE EXCEPTION 'Round % must contain matches and unresolved_records arrays',v_round_number;
    END IF;
    IF jsonb_array_length(coalesce(v_round -> 'matches','[]'::jsonb)) = 0
       AND jsonb_array_length(coalesce(v_round -> 'unresolved_records','[]'::jsonb)) = 0 THEN
      RAISE EXCEPTION 'Round % contains no Match or unresolved record',v_round_number;
    END IF;

    v_legacy_matches := '[]'::jsonb;
    FOR v_match IN SELECT value FROM jsonb_array_elements(coalesce(v_round -> 'matches','[]'::jsonb))
    LOOP
      v_unit_a := nullif(v_match ->> 'unit_a_id','')::integer;
      v_unit_b := nullif(v_match ->> 'unit_b_id','')::integer;
      v_win_a := nullif(v_match ->> 'win_a','')::integer;
      v_draw := nullif(v_match ->> 'draw','')::integer;
      v_win_b := nullif(v_match ->> 'win_b','')::integer;
      v_status := lower(coalesce(v_match ->> 'status',''));

      IF v_unit_a IS NULL OR v_unit_b IS NULL OR v_unit_a = v_unit_b
         OR v_win_a IS NULL OR v_draw IS NULL OR v_win_b IS NULL
         OR v_win_a < 0 OR v_draw < 0 OR v_win_b < 0
         OR v_win_a + v_draw + v_win_b > 5 THEN
        RAISE EXCEPTION 'Invalid Unit IDs or BO5 score (Round %, row %)',v_round_number,v_match ->> 'source_row';
      END IF;
      IF NOT EXISTS(SELECT 1 FROM public.units WHERE id=v_unit_a)
         OR NOT EXISTS(SELECT 1 FROM public.units WHERE id=v_unit_b) THEN
        RAISE EXCEPTION 'Unknown Unit ID (Round %, row %)',v_round_number,v_match ->> 'source_row';
      END IF;
      IF v_status NOT IN ('normal','continue','adjudicated','void') THEN
        RAISE EXCEPTION 'Invalid Match status %',v_status;
      END IF;

      v_result := coalesce(nullif(v_match ->> 'result','')::smallint,
        CASE WHEN v_win_a > v_win_b THEN 0 WHEN v_win_a = v_win_b THEN 1 ELSE 2 END);
      IF v_result < 0 OR v_result > 2 THEN
        RAISE EXCEPTION 'Result must be 0, 1 or 2 (Round %, row %)',v_round_number,v_match ->> 'source_row';
      END IF;
      IF (v_result=0 AND v_win_a<=v_win_b) OR (v_result=1 AND v_win_a<>v_win_b)
         OR (v_result=2 AND v_win_a>=v_win_b) THEN
        RAISE EXCEPTION 'Result does not match WinA/WinB (Round %, row %)',v_round_number,v_match ->> 'source_row';
      END IF;

      v_pass_id := coalesce(nullif(v_match ->> 'pass_id','')::integer,
                            nullif(v_match ->> 'winner_unit_id','')::integer);
      IF v_pass_id IS NOT NULL AND v_pass_id NOT IN (v_unit_a,v_unit_b) THEN
        RAISE EXCEPTION 'PassID must be one of the participants (Round %, row %)',v_round_number,v_match ->> 'source_row';
      END IF;

      v_legacy_match := jsonb_build_object(
        'unit_a_id',v_unit_a,'unit_b_id',v_unit_b,
        'win_a',v_win_a,'draw',v_draw,'win_b',v_win_b,
        'quantity_a',v_match -> 'quantity_a','quantity_b',v_match -> 'quantity_b',
        'winner_unit_id',v_pass_id,
        'status',CASE WHEN v_status IN ('continue','void') THEN 'adjudicated' ELSE v_status END,
        'source_row',v_match -> 'source_row','raw_data',coalesce(v_match -> 'raw_data','{}'::jsonb)
      );
      v_legacy_matches := v_legacy_matches || jsonb_build_array(v_legacy_match);
      v_total := v_total + 1;
    END LOOP;

    FOR v_unresolved IN SELECT value FROM jsonb_array_elements(coalesce(v_round -> 'unresolved_records','[]'::jsonb))
    LOOP
      IF nullif(v_unresolved ->> 'source_row','') IS NULL
         OR nullif(v_unresolved ->> 'reason','') IS NULL
         OR jsonb_typeof(coalesce(v_unresolved -> 'raw_data','{}'::jsonb)) <> 'object' THEN
        RAISE EXCEPTION 'Invalid unresolved record in Round %',v_round_number;
      END IF;
      v_unresolved_count := v_unresolved_count + 1;
    END LOOP;

    v_legacy_rows := v_legacy_rows || jsonb_build_array(
      jsonb_build_object('round_number',v_round_number,'matches',v_legacy_matches)
    );
  END LOOP;

  SELECT count(*),
         count(DISTINCT least((m ->> 'unit_a_id')::integer,(m ->> 'unit_b_id')::integer)::text
                      || ':' || greatest((m ->> 'unit_a_id')::integer,(m ->> 'unit_b_id')::integer)::text),
         count(DISTINCT u.unit_id)
    INTO v_match_count,v_pair_count,v_unit_count
  FROM jsonb_array_elements(coalesce(p_rows -> 3 -> 'matches','[]'::jsonb)) AS mi(m)
  CROSS JOIN LATERAL (VALUES ((m ->> 'unit_a_id')::integer),((m ->> 'unit_b_id')::integer)) AS u(unit_id);
  IF v_match_count=0 OR v_match_count<>v_pair_count
     OR v_match_count<>(v_unit_count*(v_unit_count-1)/2) THEN
    RAISE EXCEPTION 'Round 4 must contain exactly one Match for every Unit pair';
  END IF;

  v_import_result := public.import_tabs_season(p_file_name,v_legacy_rows);
  v_season_id := (v_import_result ->> 'season_id')::uuid;
  v_import_id := (v_import_result ->> 'import_id')::uuid;

  FOR v_round_number IN 1..4 LOOP
    SELECT id INTO v_round_id FROM public.rounds
    WHERE season_id=v_season_id AND round_number=v_round_number;
    v_round := p_rows -> (v_round_number - 1);
    UPDATE public.rounds SET format=CASE WHEN v_round_number=4
      THEN 'Single Match Round Robin' ELSE 'BO5' END WHERE id=v_round_id;

    FOR v_match IN SELECT value FROM jsonb_array_elements(coalesce(v_round -> 'matches','[]'::jsonb))
    LOOP
      v_unit_a := (v_match ->> 'unit_a_id')::integer;
      v_unit_b := (v_match ->> 'unit_b_id')::integer;
      v_win_a := (v_match ->> 'win_a')::integer;
      v_win_b := (v_match ->> 'win_b')::integer;
      v_result := coalesce(nullif(v_match ->> 'result','')::smallint,
        CASE WHEN v_win_a>v_win_b THEN 0 WHEN v_win_a=v_win_b THEN 1 ELSE 2 END);
      v_pass_id := coalesce(nullif(v_match ->> 'pass_id','')::integer,
                            nullif(v_match ->> 'winner_unit_id','')::integer);
      v_status := lower(v_match ->> 'status');
      UPDATE public.matches SET result=v_result,pass_id=v_pass_id,winner_unit_id=v_pass_id,status=v_status
      WHERE round_id=v_round_id AND source_row=(v_match ->> 'source_row')::integer;
    END LOOP;

    FOR v_unresolved IN SELECT value FROM jsonb_array_elements(coalesce(v_round -> 'unresolved_records','[]'::jsonb))
    LOOP
      INSERT INTO public.unresolved_records(import_id,season_id,round_number,source_row,reason,raw_data)
      VALUES(v_import_id,v_season_id,v_round_number,(v_unresolved ->> 'source_row')::integer,
        v_unresolved ->> 'reason',coalesce(v_unresolved -> 'raw_data','{}'::jsonb));
    END LOOP;
  END LOOP;

  UPDATE public.csv_imports SET
    status=CASE WHEN v_unresolved_count>0 THEN 'completed_with_unresolved' ELSE 'completed' END,
    total_rows=v_total+v_unresolved_count,valid_rows=v_total,error_rows=v_unresolved_count
  WHERE id=v_import_id;
  PERFORM public.recalculate_match_elo();

  RETURN v_import_result || jsonb_build_object('unresolved',v_unresolved_count);
END;
$function$


REVOKE ALL ON FUNCTION public.import_tabs_season_validated(text,jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.import_tabs_season_validated(text,jsonb) TO authenticated;

CREATE OR REPLACE FUNCTION public.recalculate_match_elo()
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  v_season record;
  v_round record;
  v_match record;
  v_rating_a numeric;
  v_rating_b numeric;
  v_count_a integer;
  v_count_b integer;
  v_k integer;
  v_expected_a numeric;
  v_actual_a numeric;
  v_delta_a numeric;
  v_rated_count integer := 0;
  v_excluded_count integer := 0;
  v_version constant text := 'match-round-v2-k32-20';
begin
  if auth.uid() is null or not private.is_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;

  -- Full deterministic rebuild; all writes are in this single transaction.
  delete from public.elo_match_results;
  delete from public.elo_history;
  delete from public.unit_ratings;

  insert into public.unit_ratings(unit_id)
  select id from public.units order by id;

  for v_season in
    select id, season_number
    from public.seasons
    order by season_number, created_at, id
  loop
    for v_round in
      select id, round_number
      from public.rounds
      where season_id = v_season.id
      order by round_number, id
    loop
      -- Every Match in a Round reads the same pre-Round ratings.
      for v_match in
        select m.*
        from public.matches m
        where m.round_id = v_round.id
        order by m.source_row nulls last, m.id
      loop
        select rating, rated_matches
        into v_rating_a, v_count_a
        from public.unit_ratings
        where unit_id = v_match.unit_a_id;

        select rating, rated_matches
        into v_rating_b, v_count_b
        from public.unit_ratings
        where unit_id = v_match.unit_b_id;

        v_expected_a := 1 / (1 + power(10::numeric, (v_rating_b - v_rating_a) / 400));

        if lower(coalesce(v_match.status, '')) ~ '(void|crash|invalid|adjudicat|theoretical|continue)' then
          insert into public.elo_match_results (
            match_id, season_id, round_id, rating_a_before, rating_b_before,
            expected_a, actual_a, k_factor, delta_a, delta_b, counted,
            exclusion_reason, model_version, created_at
          ) values (
            v_match.id, v_season.id, v_round.id, v_rating_a, v_rating_b,
            v_expected_a, 0, 0, 0, 0, false,
            'Excluded status: ' || v_match.status, v_version, now()
          );
          v_excluded_count := v_excluded_count + 1;
          continue;
        end if;

        if (coalesce(v_match.win_a, 0) + coalesce(v_match.draw, 0) + coalesce(v_match.win_b, 0)) <= 0 then
          insert into public.elo_match_results (
            match_id, season_id, round_id, rating_a_before, rating_b_before,
            expected_a, actual_a, k_factor, delta_a, delta_b, counted,
            exclusion_reason, model_version, created_at
          ) values (
            v_match.id, v_season.id, v_round.id, v_rating_a, v_rating_b,
            v_expected_a, 0, 0, 0, 0, false,
            'No recorded battle outcome', v_version, now()
          );
          v_excluded_count := v_excluded_count + 1;
          continue;
        end if;

        v_k := case when v_count_a < 20 or v_count_b < 20 then 32 else 20 end;
        v_actual_a :=
          (v_match.win_a + 0.5 * v_match.draw)::numeric /
          (v_match.win_a + v_match.draw + v_match.win_b);
        v_delta_a := v_k * (v_actual_a - v_expected_a);

        insert into public.elo_match_results (
          match_id, season_id, round_id, rating_a_before, rating_b_before,
          expected_a, actual_a, k_factor, delta_a, delta_b, counted,
          exclusion_reason, model_version, created_at
        ) values (
          v_match.id, v_season.id, v_round.id, v_rating_a, v_rating_b,
          v_expected_a, v_actual_a, v_k, v_delta_a, -v_delta_a, true,
          null, v_version, now()
        );
        v_rated_count := v_rated_count + 1;
      end loop;

      -- Store per-Round history. W/D/L counters classify the Match by
      -- comparing Battle wins; Elo score itself still uses Win/Draw/Loss totals.
      with per_unit as (
        select unit_id,
          sum(delta) as delta,
          sum(rated_matches) as rated_matches,
          sum(wins) as wins,
          sum(draws) as draws,
          sum(losses) as losses
        from (
          select m.unit_a_id as unit_id,
            sum(r.delta_a) as delta,
            count(*) filter (where r.counted) as rated_matches,
            sum(case when r.counted and m.win_a > m.win_b then 1 else 0 end) as wins,
            sum(case when r.counted and m.win_a = m.win_b then 1.0 else 0 end) as draws,
            sum(case when r.counted and m.win_a < m.win_b then 1 else 0 end) as losses
          from public.elo_match_results r
          join public.matches m on m.id = r.match_id
          where r.round_id = v_round.id
          group by m.unit_a_id

          union all

          select m.unit_b_id as unit_id,
            sum(r.delta_b) as delta,
            count(*) filter (where r.counted) as rated_matches,
            sum(case when r.counted and m.win_b > m.win_a then 1 else 0 end) as wins,
            sum(case when r.counted and m.win_b = m.win_a then 1.0 else 0 end) as draws,
            sum(case when r.counted and m.win_b < m.win_a then 1 else 0 end) as losses
          from public.elo_match_results r
          join public.matches m on m.id = r.match_id
          where r.round_id = v_round.id
          group by m.unit_b_id
        ) side_rows
        group by unit_id
      )
      insert into public.elo_history (
        unit_id, season_id, round_id, rating_before, rating_after, delta,
        rated_matches_in_round, total_rated_matches, wins_in_round,
        draws_in_round, losses_in_round, is_provisional, model_version
      )
      select
        p.unit_id, v_season.id, v_round.id, ur.rating,
        ur.rating + p.delta, p.delta, p.rated_matches,
        ur.rated_matches + p.rated_matches, p.wins, p.draws, p.losses,
        (ur.rated_matches + p.rated_matches) < 20, v_version
      from per_unit p
      join public.unit_ratings ur on ur.unit_id = p.unit_id;

      -- Apply the summed Round delta simultaneously to every participating Unit.
      with per_unit as (
        select unit_id,
          sum(delta) as delta,
          sum(rated_matches) as rated_matches,
          sum(wins) as wins,
          sum(draws) as draws,
          sum(losses) as losses
        from (
          select m.unit_a_id as unit_id,
            sum(r.delta_a) as delta,
            count(*) filter (where r.counted) as rated_matches,
            sum(case when r.counted and m.win_a > m.win_b then 1 else 0 end) as wins,
            sum(case when r.counted and m.win_a = m.win_b then 1.0 else 0 end) as draws,
            sum(case when r.counted and m.win_a < m.win_b then 1 else 0 end) as losses
          from public.elo_match_results r
          join public.matches m on m.id = r.match_id
          where r.round_id = v_round.id
          group by m.unit_a_id

          union all

          select m.unit_b_id as unit_id,
            sum(r.delta_b) as delta,
            count(*) filter (where r.counted) as rated_matches,
            sum(case when r.counted and m.win_b > m.win_a then 1 else 0 end) as wins,
            sum(case when r.counted and m.win_b = m.win_a then 1.0 else 0 end) as draws,
            sum(case when r.counted and m.win_b < m.win_a then 1 else 0 end) as losses
          from public.elo_match_results r
          join public.matches m on m.id = r.match_id
          where r.round_id = v_round.id
          group by m.unit_b_id
        ) side_rows
        group by unit_id
      )
      update public.unit_ratings ur
      set rating = ur.rating + p.delta,
          rated_matches = ur.rated_matches + p.rated_matches,
          wins = ur.wins + p.wins,
          draws = ur.draws + p.draws,
          losses = ur.losses + p.losses,
          peak_rating = greatest(ur.peak_rating, ur.rating + p.delta),
          is_provisional = (ur.rated_matches + p.rated_matches) < 20,
          model_version = v_version,
          updated_at = now()
      from per_unit p
      where ur.unit_id = p.unit_id;
    end loop;
  end loop;

  return jsonb_build_object(
    'model_version', v_version,
    'units_rated', (select count(*) from public.unit_ratings where rated_matches > 0),
    'rated_matches', v_rated_count,
    'excluded_matches', v_excluded_count,
    'history_rows', (select count(*) from public.elo_history),
    'rounding', 'stored to 6 decimal places; full precision used during calculation'
  );
end;
$function$

