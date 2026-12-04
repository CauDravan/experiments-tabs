create table public.season_award_corrections (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.seasons(id) on delete restrict,
  reason text not null check (length(btrim(reason)) > 0),
  before_placements jsonb not null,
  after_placements jsonb not null,
  created_at timestamptz not null default now(),
  created_by uuid not null references auth.users(id)
);

alter table public.season_award_corrections enable row level security;
grant select on public.season_award_corrections to authenticated;
create policy "Admins read award corrections" on public.season_award_corrections
for select to authenticated using ((select private.is_admin()));

alter table public.unit_achievements
  add column is_superseded boolean not null default false,
  add column correction_id uuid references public.season_award_corrections(id),
  add column superseded_by_correction_id uuid references public.season_award_corrections(id);
alter table public.unit_title_history
  add column is_superseded boolean not null default false,
  add column correction_id uuid references public.season_award_corrections(id),
  add column superseded_by_correction_id uuid references public.season_award_corrections(id);

alter table public.unit_achievements drop constraint unit_achievements_season_id_unit_id_key;
alter table public.unit_title_history drop constraint unit_title_history_season_id_unit_id_key;

create unique index unit_achievements_one_active_season_award_idx
  on public.unit_achievements(season_id, unit_id) where is_superseded = false;
create unique index unit_title_history_one_active_season_title_idx
  on public.unit_title_history(season_id, unit_id) where is_superseded = false;
create index season_award_corrections_season_created_idx
  on public.season_award_corrections(season_id, created_at desc);

grant select (is_superseded) on public.unit_achievements to anon;
grant select (is_superseded) on public.unit_title_history to anon;

create or replace function public.correct_season_awards(
  p_season_id uuid,
  p_placements jsonb,
  p_reason text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_review public.season_award_reviews%rowtype;
  v_before jsonb;
  v_after jsonb;
  v_correction_id uuid;
  v_affected_unit_ids integer[];
  v_input_count integer;
  v_distinct_count integer;
  v_unit_id integer;
  v_row record;
  v_title_code text;
  v_previous_title text;
  v_title_before text;
  v_is_upgrade boolean;
  v_updated_units integer := 0;
begin
  if auth.uid() is null or not (select private.is_admin()) then
    raise exception 'Only Admin can correct Season awards';
  end if;
  if p_reason is null or length(btrim(p_reason)) = 0 then
    raise exception 'A correction reason is required';
  end if;
  if jsonb_typeof(p_placements) is distinct from 'array' then
    raise exception 'Corrected Final List must be an array';
  end if;
  if jsonb_array_length(p_placements) = 0 then
    raise exception 'Corrected Final List must not be empty';
  end if;
  if exists (
    select 1 from jsonb_array_elements(p_placements) as x(item)
    where item->>'unit_id' is null
       or item->>'placement' is null
       or (item->>'unit_id') !~ '^[0-9]+$'
       or (item->>'placement') !~ '^[0-9]+$'
       or (item->>'placement')::integer < 1
  ) then
    raise exception 'Every placement must contain a valid Unit ID and a positive integer placement';
  end if;

  select count(*)::integer,
         count(distinct (item->>'unit_id')::integer)::integer
  into v_input_count, v_distinct_count
  from jsonb_array_elements(p_placements) as x(item);
  if v_input_count <> v_distinct_count then
    raise exception 'A Unit may appear only once in the Final List';
  end if;

  select * into v_review
  from public.season_award_reviews
  where season_id = p_season_id
  for update;
  if not found or v_review.status <> 'confirmed' then
    raise exception 'Only a confirmed Season can be corrected';
  end if;
  if not exists (select 1 from public.seasons where id = p_season_id and status = 'completed') then
    raise exception 'Only completed Seasons can be corrected';
  end if;

  if exists (
    select 1 from jsonb_array_elements(p_placements) as x(item)
    left join public.season_units su
      on su.season_id = p_season_id and su.unit_id = (item->>'unit_id')::integer
    where su.unit_id is null
  ) then
    raise exception 'Every corrected Unit must belong to this Season roster';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object('unit_id', p.unit_id, 'placement', p.placement)
                            order by p.placement, p.unit_id), '[]'::jsonb)
  into v_before
  from public.season_final_placements p
  where p.season_id = p_season_id;

  select coalesce(jsonb_agg(jsonb_build_object('unit_id', (item->>'unit_id')::integer,
                                               'placement', (item->>'placement')::integer)
                            order by (item->>'placement')::integer, (item->>'unit_id')::integer), '[]'::jsonb)
  into v_after
  from jsonb_array_elements(p_placements) as x(item);

  if v_before = v_after then
    raise exception 'The corrected Final List is unchanged';
  end if;

  select array_agg(unit_id order by unit_id)
  into v_affected_unit_ids
  from (
    select p.unit_id from public.season_final_placements p where p.season_id = p_season_id
    union
    select (item->>'unit_id')::integer from jsonb_array_elements(p_placements) as x(item)
  ) affected;

  insert into public.season_award_corrections
    (season_id, reason, before_placements, after_placements, created_by)
  values (p_season_id, btrim(p_reason), v_before, v_after, auth.uid())
  returning id into v_correction_id;

  update public.unit_achievements
  set is_superseded = true, superseded_by_correction_id = v_correction_id
  where season_id = p_season_id
    and unit_id = any(v_affected_unit_ids)
    and is_superseded = false;

  delete from public.season_final_placements where season_id = p_season_id;
  insert into public.season_final_placements (season_id, unit_id, placement)
  select p_season_id, (item->>'unit_id')::integer, (item->>'placement')::integer
  from jsonb_array_elements(p_placements) as x(item);

  insert into public.unit_achievements
    (season_id, unit_id, achievement_code, placement, awarded_at, awarded_by, correction_id)
  select p_season_id, (item->>'unit_id')::integer,
    case (item->>'placement')::integer
      when 1 then 'champion' when 2 then 'runner_up' when 3 then 'third_place' else 'final_list'
    end,
    (item->>'placement')::integer, coalesce(v_review.confirmed_at, now()), auth.uid(), v_correction_id
  from jsonb_array_elements(p_placements) as x(item);

  update public.unit_title_history
  set is_superseded = true, superseded_by_correction_id = v_correction_id
  where unit_id = any(v_affected_unit_ids) and is_superseded = false;

  for v_unit_id in select unnest(v_affected_unit_ids)
  loop
    v_previous_title := null;
    for v_row in
      select p.season_id, p.placement, s.season_number, r.confirmed_at, r.confirmed_by
      from public.season_final_placements p
      join public.season_award_reviews r on r.season_id = p.season_id and r.status = 'confirmed'
      join public.seasons s on s.id = p.season_id
      where p.unit_id = v_unit_id
      order by s.season_number
    loop
      v_title_code := case v_row.placement when 1 then 'TM' when 2 then 'FM' when 3 then 'UM' else 'CM' end;
      v_title_before := v_previous_title;
      v_is_upgrade := v_previous_title is null
        or (case v_title_code when 'CM' then 1 when 'UM' then 2 when 'FM' then 3 when 'TM' then 4 end)
         > (case v_previous_title when 'CM' then 1 when 'UM' then 2 when 'FM' then 3 when 'TM' then 4 else 0 end);

      insert into public.unit_title_history
        (unit_id, season_id, title_code, previous_title_code, is_upgrade, placement,
         awarded_at, awarded_by, correction_id)
      values (v_unit_id, v_row.season_id, v_title_code, v_title_before, v_is_upgrade,
         v_row.placement, coalesce(v_row.confirmed_at, now()), v_row.confirmed_by, v_correction_id);

      if v_is_upgrade then v_previous_title := v_title_code; end if;
    end loop;
    v_updated_units := v_updated_units + 1;
  end loop;

  delete from public.unit_titles where unit_id = any(v_affected_unit_ids);
  insert into public.unit_titles
    (unit_id, title_code, achieved_season_id, achieved_placement, awarded_at, awarded_by)
  select distinct on (h.unit_id)
    h.unit_id, h.title_code, h.season_id, h.placement, h.awarded_at, h.awarded_by
  from public.unit_title_history h
  join public.seasons s on s.id = h.season_id
  where h.unit_id = any(v_affected_unit_ids) and h.is_superseded = false
  order by h.unit_id,
    case h.title_code when 'CM' then 1 when 'UM' then 2 when 'FM' then 3 when 'TM' then 4 end desc,
    s.season_number asc, h.awarded_at asc, h.placement asc;

  return jsonb_build_object('season_id', p_season_id, 'correction_id', v_correction_id,
    'status', 'corrected', 'affected_units', v_updated_units);
end;
$$;

revoke all on function public.correct_season_awards(uuid, jsonb, text) from public, anon;
grant execute on function public.correct_season_awards(uuid, jsonb, text) to authenticated;
