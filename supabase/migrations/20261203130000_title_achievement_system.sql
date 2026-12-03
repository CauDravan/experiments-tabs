-- Title & Achievement System
-- Business rules: TM/FM/UM/CM are awarded only after Admin confirms the Season Final List and placements.
-- Titles only upgrade (CM -> UM -> FM -> TM); achievements are permanent per-Season records.

create table public.season_award_reviews (
  season_id uuid primary key references public.seasons(id) on delete restrict,
  status text not null default 'draft' check (status in ('draft','confirmed')),
  notes text,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users(id),
  confirmed_at timestamptz,
  confirmed_by uuid references auth.users(id),
  constraint season_award_reviews_confirmation_check
    check ((status = 'draft' and confirmed_at is null and confirmed_by is null)
        or (status = 'confirmed' and confirmed_at is not null and confirmed_by is not null))
);

create table public.season_final_placements (
  season_id uuid not null references public.seasons(id) on delete restrict,
  unit_id integer not null references public.units(id) on delete restrict,
  placement integer not null check (placement > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (season_id, unit_id),
  foreign key (season_id) references public.season_award_reviews(season_id) on delete restrict
);

create table public.unit_achievements (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.seasons(id) on delete restrict,
  unit_id integer not null references public.units(id) on delete restrict,
  achievement_code text not null check (achievement_code in ('champion','runner_up','third_place','final_list')),
  placement integer not null check (placement > 0),
  awarded_at timestamptz not null default now(),
  awarded_by uuid references auth.users(id),
  unique (season_id, unit_id)
);

create table public.unit_titles (
  unit_id integer primary key references public.units(id) on delete restrict,
  title_code text not null check (title_code in ('CM','UM','FM','TM')),
  achieved_season_id uuid not null references public.seasons(id) on delete restrict,
  achieved_placement integer not null check (achieved_placement > 0),
  awarded_at timestamptz not null default now(),
  awarded_by uuid references auth.users(id)
);

create table public.unit_title_history (
  id uuid primary key default gen_random_uuid(),
  unit_id integer not null references public.units(id) on delete restrict,
  season_id uuid not null references public.seasons(id) on delete restrict,
  title_code text not null check (title_code in ('CM','UM','FM','TM')),
  previous_title_code text check (previous_title_code is null or previous_title_code in ('CM','UM','FM','TM')),
  is_upgrade boolean not null,
  placement integer not null check (placement > 0),
  awarded_at timestamptz not null default now(),
  awarded_by uuid references auth.users(id),
  unique (season_id, unit_id)
);

create index season_final_placements_season_idx on public.season_final_placements(season_id, placement);
create index unit_achievements_unit_idx on public.unit_achievements(unit_id, awarded_at desc);
create index unit_title_history_unit_idx on public.unit_title_history(unit_id, awarded_at desc);

alter table public.season_award_reviews enable row level security;
alter table public.season_final_placements enable row level security;
alter table public.unit_achievements enable row level security;
alter table public.unit_titles enable row level security;
alter table public.unit_title_history enable row level security;

grant select, insert, update, delete on public.season_award_reviews to authenticated;
grant select, insert, update, delete on public.season_final_placements to authenticated;
grant select, insert, update, delete on public.unit_achievements to authenticated;
grant select, insert, update, delete on public.unit_titles to authenticated;
grant select, insert, update, delete on public.unit_title_history to authenticated;

create policy "Authenticated read season award reviews" on public.season_award_reviews
for select to authenticated using (true);
create policy "Admins manage season award reviews" on public.season_award_reviews
for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));

create policy "Authenticated read final placements" on public.season_final_placements
for select to authenticated using (true);
create policy "Admins manage final placements" on public.season_final_placements
for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));

create policy "Authenticated read unit achievements" on public.unit_achievements
for select to authenticated using (true);
create policy "Admins manage unit achievements" on public.unit_achievements
for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));

create policy "Authenticated read unit titles" on public.unit_titles
for select to authenticated using (true);
create policy "Admins manage unit titles" on public.unit_titles
for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));

create policy "Authenticated read unit title history" on public.unit_title_history
for select to authenticated using (true);
create policy "Admins manage unit title history" on public.unit_title_history
for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));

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
    on conflict (season_id, unit_id) do nothing;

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
    on conflict (season_id, unit_id) do nothing;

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
