-- Peak Elo is the highest post-rated-Round rating, excluding the initial 1000 baseline.
-- Units without any rated Match have no Peak Elo yet (NULL).
ALTER TABLE public.unit_ratings
  ALTER COLUMN peak_rating DROP NOT NULL,
  ALTER COLUMN peak_rating DROP DEFAULT;

UPDATE public.unit_ratings AS ur
SET peak_rating = (
  SELECT MAX(eh.rating_after)
  FROM public.elo_history AS eh
  WHERE eh.unit_id = ur.unit_id
    AND eh.total_rated_matches > 0
);

COMMENT ON COLUMN public.unit_ratings.peak_rating IS
  'Highest rating_after recorded after a Round containing at least one rated Match; NULL until the Unit has a rated Match.';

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
  delete from public.elo_match_results where true;
  delete from public.elo_history where true;
  delete from public.unit_ratings where true;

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
            sum(case when lower(coalesce(m.status, '')) in ('normal', 'adjudicated', 'continue') and m.win_a > m.win_b then 1 else 0 end) as wins,
            sum(case when lower(coalesce(m.status, '')) in ('normal', 'adjudicated', 'continue') and m.win_a = m.win_b then 1.0 else 0 end) as draws,
            sum(case when lower(coalesce(m.status, '')) in ('normal', 'adjudicated', 'continue') and m.win_a < m.win_b then 1 else 0 end) as losses
          from public.elo_match_results r
          join public.matches m on m.id = r.match_id
          where r.round_id = v_round.id
          group by m.unit_a_id

          union all

          select m.unit_b_id as unit_id,
            sum(r.delta_b) as delta,
            count(*) filter (where r.counted) as rated_matches,
            sum(case when lower(coalesce(m.status, '')) in ('normal', 'adjudicated', 'continue') and m.win_b > m.win_a then 1 else 0 end) as wins,
            sum(case when lower(coalesce(m.status, '')) in ('normal', 'adjudicated', 'continue') and m.win_b = m.win_a then 1.0 else 0 end) as draws,
            sum(case when lower(coalesce(m.status, '')) in ('normal', 'adjudicated', 'continue') and m.win_b < m.win_a then 1 else 0 end) as losses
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
            sum(case when lower(coalesce(m.status, '')) in ('normal', 'adjudicated', 'continue') and m.win_a > m.win_b then 1 else 0 end) as wins,
            sum(case when lower(coalesce(m.status, '')) in ('normal', 'adjudicated', 'continue') and m.win_a = m.win_b then 1.0 else 0 end) as draws,
            sum(case when lower(coalesce(m.status, '')) in ('normal', 'adjudicated', 'continue') and m.win_a < m.win_b then 1 else 0 end) as losses
          from public.elo_match_results r
          join public.matches m on m.id = r.match_id
          where r.round_id = v_round.id
          group by m.unit_a_id

          union all

          select m.unit_b_id as unit_id,
            sum(r.delta_b) as delta,
            count(*) filter (where r.counted) as rated_matches,
            sum(case when lower(coalesce(m.status, '')) in ('normal', 'adjudicated', 'continue') and m.win_b > m.win_a then 1 else 0 end) as wins,
            sum(case when lower(coalesce(m.status, '')) in ('normal', 'adjudicated', 'continue') and m.win_b = m.win_a then 1.0 else 0 end) as draws,
            sum(case when lower(coalesce(m.status, '')) in ('normal', 'adjudicated', 'continue') and m.win_b < m.win_a then 1 else 0 end) as losses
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
          peak_rating = case
            when ur.rated_matches + p.rated_matches > 0
            then greatest(coalesce(ur.peak_rating, ur.rating + p.delta), ur.rating + p.delta)
            else null
          end,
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

