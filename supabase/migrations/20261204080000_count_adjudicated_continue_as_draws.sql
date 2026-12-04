-- Adjudicated and Continue Matches count as Draws in all-time W-D-L,
-- while remaining excluded from Elo calculations.
do $$
declare
  v_definition text;
  v_old text;
begin
  select pg_get_functiondef('public.recalculate_match_elo()'::regprocedure)
    into v_definition;

  v_old := 'sum(case when r.counted and m.win_a > m.win_b then 1 else 0 end) as wins';
  if position(v_old in v_definition) = 0 then raise exception 'Could not find Unit A wins aggregation'; end if;
  v_definition := replace(v_definition, v_old,
    'sum(case when lower(coalesce(m.status, '''')) = ''normal'' and m.win_a > m.win_b then 1 else 0 end) as wins');

  v_old := 'sum(case when r.counted and m.win_a = m.win_b then 1.0 else 0 end) as draws';
  if position(v_old in v_definition) = 0 then raise exception 'Could not find Unit A draws aggregation'; end if;
  v_definition := replace(v_definition, v_old,
    'sum(case when lower(coalesce(m.status, '''')) in (''adjudicated'', ''continue'') or (lower(coalesce(m.status, '''')) = ''normal'' and m.win_a = m.win_b) then 1.0 else 0 end) as draws');

  v_old := 'sum(case when r.counted and m.win_a < m.win_b then 1 else 0 end) as losses';
  if position(v_old in v_definition) = 0 then raise exception 'Could not find Unit A losses aggregation'; end if;
  v_definition := replace(v_definition, v_old,
    'sum(case when lower(coalesce(m.status, '''')) = ''normal'' and m.win_a < m.win_b then 1 else 0 end) as losses');

  v_old := 'sum(case when r.counted and m.win_b > m.win_a then 1 else 0 end) as wins';
  if position(v_old in v_definition) = 0 then raise exception 'Could not find Unit B wins aggregation'; end if;
  v_definition := replace(v_definition, v_old,
    'sum(case when lower(coalesce(m.status, '''')) = ''normal'' and m.win_b > m.win_a then 1 else 0 end) as wins');

  v_old := 'sum(case when r.counted and m.win_b = m.win_a then 1.0 else 0 end) as draws';
  if position(v_old in v_definition) = 0 then raise exception 'Could not find Unit B draws aggregation'; end if;
  v_definition := replace(v_definition, v_old,
    'sum(case when lower(coalesce(m.status, '''')) in (''adjudicated'', ''continue'') or (lower(coalesce(m.status, '''')) = ''normal'' and m.win_b = m.win_a) then 1.0 else 0 end) as draws');

  v_old := 'sum(case when r.counted and m.win_b < m.win_a then 1 else 0 end) as losses';
  if position(v_old in v_definition) = 0 then raise exception 'Could not find Unit B losses aggregation'; end if;
  v_definition := replace(v_definition, v_old,
    'sum(case when lower(coalesce(m.status, '''')) = ''normal'' and m.win_b < m.win_a then 1 else 0 end) as losses');

  execute v_definition;
end $$;
