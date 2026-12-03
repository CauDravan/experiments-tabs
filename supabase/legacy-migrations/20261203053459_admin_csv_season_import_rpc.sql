create or replace function public.import_tabs_season(
  p_file_name text,
  p_rows jsonb
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text;
  v_season_id uuid;
  v_import_id uuid;
  v_season_number integer;
  v_round_id uuid;
  v_round jsonb;
  v_match jsonb;
  v_round_number integer;
  v_total integer := 0;
  v_units integer := 0;
  v_round_count integer := 0;
begin
  select role into v_role from public.profiles where id = auth.uid();
  if v_role is distinct from 'admin' then
    raise exception 'Only administrators can import a Season';
  end if;
  if p_file_name is null or length(trim(p_file_name)) = 0 then
    raise exception 'CSV file name is required';
  end if;
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) <> 4 then
    raise exception 'CSV must contain exactly four Round blocks';
  end if;

  if exists (
    select 1 from public.seasons
    where lower(name) = lower(regexp_replace(p_file_name, '\\.csv$', '', 'i'))
  ) then
    raise exception 'A Season with this file name already exists';
  end if;

  select coalesce(max(season_number), 0) + 1 into v_season_number from public.seasons;
  insert into public.seasons(season_number, name, status)
  values (v_season_number, 'Season ' || lpad(v_season_number::text, 2, '0'), 'completed')
  returning id into v_season_id;

  insert into public.csv_imports(season_id, imported_by, file_name, status, total_rows, valid_rows, error_rows)
  values (v_season_id, auth.uid(), p_file_name, 'importing', 0, 0, 0)
  returning id into v_import_id;

  for v_round_number in 1..4 loop
    v_round := p_rows -> (v_round_number - 1);
    if jsonb_typeof(v_round -> 'matches') <> 'array' or jsonb_array_length(v_round -> 'matches') = 0 then
      raise exception 'Round % contains no matches', v_round_number;
    end if;

    insert into public.rounds(season_id, round_number, name, format, status)
    values (
      v_season_id,
      v_round_number,
      'Round ' || v_round_number,
      case when v_round_number = 4 then 'Full Round Robin · BO5' else 'BO5' end,
      'completed'
    ) returning id into v_round_id;

    for v_match in select value from jsonb_array_elements(v_round -> 'matches')
    loop
      if not exists (select 1 from public.units where id = (v_match ->> 'unit_a_id')::integer) then
        raise exception 'Unknown Unit ID % in Round %, source row %', v_match ->> 'unit_a_id', v_round_number, v_match ->> 'source_row';
      end if;
      if not exists (select 1 from public.units where id = (v_match ->> 'unit_b_id')::integer) then
        raise exception 'Unknown Unit ID % in Round %, source row %', v_match ->> 'unit_b_id', v_round_number, v_match ->> 'source_row';
      end if;
      if (v_match ->> 'unit_a_id')::integer = (v_match ->> 'unit_b_id')::integer then
        raise exception 'A Unit cannot play against itself (Round %, row %)', v_round_number, v_match ->> 'source_row';
      end if;
      if coalesce((v_match ->> 'win_a')::integer, -1) < 0
        or coalesce((v_match ->> 'draw')::integer, -1) < 0
        or coalesce((v_match ->> 'win_b')::integer, -1) < 0 then
        raise exception 'Negative or missing score (Round %, row %)', v_round_number, v_match ->> 'source_row';
      end if;
      if coalesce(v_match ->> 'status', '') not in ('normal', 'adjudicated') then
        raise exception 'Invalid Match status (Round %, row %)', v_round_number, v_match ->> 'source_row';
      end if;
      if nullif(v_match ->> 'winner_unit_id', '') is not null
        and (v_match ->> 'winner_unit_id')::integer not in ((v_match ->> 'unit_a_id')::integer, (v_match ->> 'unit_b_id')::integer) then
        raise exception 'Winner must be one of the two participants (Round %, row %)', v_round_number, v_match ->> 'source_row';
      end if;

      insert into public.matches(
        round_id, unit_a_id, unit_b_id, win_a, draw, win_b,
        quantity_a, quantity_b, winner_unit_id, status, source_row, raw_data
      ) values (
        v_round_id,
        (v_match ->> 'unit_a_id')::integer,
        (v_match ->> 'unit_b_id')::integer,
        (v_match ->> 'win_a')::integer,
        (v_match ->> 'draw')::integer,
        (v_match ->> 'win_b')::integer,
        nullif(v_match ->> 'quantity_a', '')::integer,
        nullif(v_match ->> 'quantity_b', '')::integer,
        nullif(v_match ->> 'winner_unit_id', '')::integer,
        v_match ->> 'status',
        (v_match ->> 'source_row')::integer,
        coalesce(v_match -> 'raw_data', '{}'::jsonb)
      );
      v_total := v_total + 1;
    end loop;
    v_round_count := v_round_count + 1;
  end loop;

  insert into public.season_units(season_id, unit_id, status)
  select distinct v_season_id, unit_id, 'participating'
  from (
    select (m ->> 'unit_a_id')::integer unit_id from jsonb_array_elements(p_rows) r cross join lateral jsonb_array_elements(r -> 'matches') m
    union
    select (m ->> 'unit_b_id')::integer unit_id from jsonb_array_elements(p_rows) r cross join lateral jsonb_array_elements(r -> 'matches') m
  ) participants;

  get diagnostics v_units = row_count;

  update public.csv_imports
  set status = 'completed', total_rows = v_total, valid_rows = v_total, error_rows = 0
  where id = v_import_id;

  perform public.recalculate_match_elo();

  return jsonb_build_object(
    'season_id', v_season_id,
    'season_number', v_season_number,
    'season_name', 'Season ' || lpad(v_season_number::text, 2, '0'),
    'import_id', v_import_id,
    'rounds', v_round_count,
    'matches', v_total,
    'units', v_units
  );
end;
$$;

revoke all on function public.import_tabs_season(text, jsonb) from public, anon;
grant execute on function public.import_tabs_season(text, jsonb) to authenticated;
;
