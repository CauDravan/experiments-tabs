-- W-D-L is the Unit's Battle-win record, not the Match advancement result.
-- Normal, adjudicated and continue Matches all use Battle-win comparison.
-- Adjudicated/continue remain excluded from Elo above.
do $$
declare
  v_definition text;
  v_old text;
begin
  select pg_get_functiondef('public.recalculate_match_elo()'::regprocedure)
    into v_definition;

  v_old := 'sum(case when lower(coalesce(m.status, '''')) = ''normal'' and m.win_a > m.win_b then 1 else 0 end) as wins';
  if position(v_old in v_definition) = 0 then raise exception 'Unit A wins expression not found'; end if;
  v_definition := replace(v_definition, v_old,
    'sum(case when lower(coalesce(m.status, '''')) in (''normal'', ''adjudicated'', ''continue'') and m.win_a > m.win_b then 1 else 0 end) as wins');

  v_old := 'sum(case when lower(coalesce(m.status, '''')) in (''adjudicated'', ''continue'') or (lower(coalesce(m.status, '''')) = ''normal'' and m.win_a = m.win_b) then 1.0 else 0 end) as draws';
  if position(v_old in v_definition) = 0 then raise exception 'Unit A draws expression not found'; end if;
  v_definition := replace(v_definition, v_old,
    'sum(case when lower(coalesce(m.status, '''')) in (''normal'', ''adjudicated'', ''continue'') and m.win_a = m.win_b then 1.0 else 0 end) as draws');

  v_old := 'sum(case when lower(coalesce(m.status, '''')) = ''normal'' and m.win_a < m.win_b then 1 else 0 end) as losses';
  if position(v_old in v_definition) = 0 then raise exception 'Unit A losses expression not found'; end if;
  v_definition := replace(v_definition, v_old,
    'sum(case when lower(coalesce(m.status, '''')) in (''normal'', ''adjudicated'', ''continue'') and m.win_a < m.win_b then 1 else 0 end) as losses');

  v_old := 'sum(case when lower(coalesce(m.status, '''')) = ''normal'' and m.win_b > m.win_a then 1 else 0 end) as wins';
  if position(v_old in v_definition) = 0 then raise exception 'Unit B wins expression not found'; end if;
  v_definition := replace(v_definition, v_old,
    'sum(case when lower(coalesce(m.status, '''')) in (''normal'', ''adjudicated'', ''continue'') and m.win_b > m.win_a then 1 else 0 end) as wins');

  v_old := 'sum(case when lower(coalesce(m.status, '''')) in (''adjudicated'', ''continue'') or (lower(coalesce(m.status, '''')) = ''normal'' and m.win_b = m.win_a) then 1.0 else 0 end) as draws';
  if position(v_old in v_definition) = 0 then raise exception 'Unit B draws expression not found'; end if;
  v_definition := replace(v_definition, v_old,
    'sum(case when lower(coalesce(m.status, '''')) in (''normal'', ''adjudicated'', ''continue'') and m.win_b = m.win_a then 1.0 else 0 end) as draws');

  v_old := 'sum(case when lower(coalesce(m.status, '''')) = ''normal'' and m.win_b < m.win_a then 1 else 0 end) as losses';
  if position(v_old in v_definition) = 0 then raise exception 'Unit B losses expression not found'; end if;
  v_definition := replace(v_definition, v_old,
    'sum(case when lower(coalesce(m.status, '''')) in (''normal'', ''adjudicated'', ''continue'') and m.win_b < m.win_a then 1 else 0 end) as losses');

  execute v_definition;
end $$;
