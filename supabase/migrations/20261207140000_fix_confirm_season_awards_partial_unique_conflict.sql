-- Fix award confirmation after active-history indexes became partial unique indexes.
-- The conflict targets must include the same predicate as their indexes so PostgreSQL
-- can infer them. Keep the existing indexes and correction/audit behavior unchanged.

create or replace function public.confirm_season_awards(p_season_id uuid, p_notes text default null)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_review public.season_award_reviews%rowtype;
  v_placement record;
  v_achievement_code text;
  v_title_code text;
  v_previous_title text;
  v_is_upgrade boolean;
  v_awarded integer := 0;
  v_upgraded integer := 0;
begin
  if not (select private.is_admin()) then
    raise exception 'Only Admin can confirm Season awards';
  end if;

  select * into v_review
  from public.season_award_reviews
  where season_id = p_season_id
  for update;

  if not found then
    raise exception 'Award review does not exist for this Season';
  end if;

  if v_review.status = 'confirmed' then
    return jsonb_build_object('season_id', p_season_id, 'status', 'confirmed', 'already_confirmed', true);
  end if;

  if not exists (select 1 from public.seasons where id = p_season_id and status = 'completed') then
    raise exception 'Only completed Seasons can be finalized';
  end if;

  if not exists (select 1 from public.season_final_placements where season_id = p_season_id) then
    raise exception 'Final List is empty';
  end if;

  if exists (
    select 1 from public.season_final_placements p
    left join public.season_units su on su.season_id = p.season_id and su.unit_id = p.unit_id
    where p.season_id = p_season_id and su.unit_id is null
  ) then
    raise exception 'Every Final List Unit must belong to the Season roster';
  end if;

  for v_placement in
    select p.unit_id, p.placement
    from public.season_final_placements p
    where p.season_id = p_season_id
    order by p.placement, p.unit_id
  loop
    v_achievement_code := case v_placement.placement
      when 1 then 'champion' when 2 then 'runner_up' when 3 then 'third_place' else 'final_list' end;
    v_title_code := case v_placement.placement
      when 1 then 'TM' when 2 then 'FM' when 3 then 'UM' else 'CM' end;

    insert into public.unit_achievements
      (season_id, unit_id, achievement_code, placement, awarded_by)
    values (p_season_id, v_placement.unit_id, v_achievement_code, v_placement.placement, auth.uid())
    on conflict (season_id, unit_id)
      where (is_superseded = false)
      do nothing;

    select title_code into v_previous_title
    from public.unit_titles where unit_id = v_placement.unit_id for update;

    v_is_upgrade := case
      when v_previous_title is null then true
      else case v_title_code
        when 'CM' then false
        when 'UM' then v_previous_title = 'CM'
        when 'FM' then v_previous_title in ('CM','UM')
        when 'TM' then v_previous_title in ('CM','UM','FM')
      end
    end;

    insert into public.unit_title_history
      (unit_id, season_id, title_code, previous_title_code, is_upgrade, placement, awarded_by)
    values (v_placement.unit_id, p_season_id, v_title_code, v_previous_title, v_is_upgrade, v_placement.placement, auth.uid())
    on conflict (season_id, unit_id)
      where (is_superseded = false)
      do nothing;

    if v_is_upgrade then
      insert into public.unit_titles
        (unit_id, title_code, achieved_season_id, achieved_placement, awarded_by)
      values (v_placement.unit_id, v_title_code, p_season_id, v_placement.placement, auth.uid())
      on conflict (unit_id) do update set
        title_code = excluded.title_code,
        achieved_season_id = excluded.achieved_season_id,
        achieved_placement = excluded.achieved_placement,
        awarded_at = now(),
        awarded_by = excluded.awarded_by;
      v_upgraded := v_upgraded + 1;
    end if;
    v_awarded := v_awarded + 1;
  end loop;

  update public.season_award_reviews
  set status = 'confirmed', notes = coalesce(p_notes, notes),
      confirmed_at = now(), confirmed_by = auth.uid()
  where season_id = p_season_id;

  return jsonb_build_object('season_id', p_season_id, 'status', 'confirmed',
    'units_awarded', v_awarded, 'titles_upgraded', v_upgraded);
end;
$$;

revoke all on function public.confirm_season_awards(uuid, text) from public, anon;
grant execute on function public.confirm_season_awards(uuid, text) to authenticated;
