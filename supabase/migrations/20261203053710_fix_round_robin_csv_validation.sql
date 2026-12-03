create or replace function public.import_tabs_season_validated(
  p_file_name text,
  p_rows jsonb
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_match_count integer;
  v_pair_count integer;
  v_unit_count integer;
begin
  if exists (select 1 from public.csv_imports where lower(file_name) = lower(p_file_name)) then
    raise exception 'This CSV file name has already been imported';
  end if;

  select count(distinct m::text),
         count(distinct least((m ->> 'unit_a_id')::integer, (m ->> 'unit_b_id')::integer)::text
                        || ':' ||
                        greatest((m ->> 'unit_a_id')::integer, (m ->> 'unit_b_id')::integer)::text),
         count(distinct unit_id)
    into v_match_count, v_pair_count, v_unit_count
  from jsonb_array_elements(p_rows -> 3 -> 'matches') m
  cross join lateral (
    values ((m ->> 'unit_a_id')::integer), ((m ->> 'unit_b_id')::integer)
  ) as units(unit_id);

  if v_match_count = 0 then
    raise exception 'Round 4 contains no matches';
  end if;
  if v_match_count <> v_pair_count then
    raise exception 'Round 4 contains duplicate Unit pairings';
  end if;
  if v_match_count <> (v_unit_count * (v_unit_count - 1) / 2) then
    raise exception 'Round 4 must contain exactly one Match for every Unit pair';
  end if;

  return public.import_tabs_season(p_file_name, p_rows);
end;
$$;

revoke all on function public.import_tabs_season_validated(text, jsonb) from public, anon;
grant execute on function public.import_tabs_season_validated(text, jsonb) to authenticated;
;
