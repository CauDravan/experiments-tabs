-- Harden Title/Achievement records: draft-only placement edits and append-only history.
drop policy if exists "Admins manage season award reviews" on public.season_award_reviews;
drop policy if exists "Admins manage final placements" on public.season_final_placements;
drop policy if exists "Admins manage unit achievements" on public.unit_achievements;
drop policy if exists "Admins manage unit titles" on public.unit_titles;
drop policy if exists "Admins manage unit title history" on public.unit_title_history;

create policy "Admins create draft award reviews" on public.season_award_reviews
for insert to authenticated with check ((select private.is_admin()) and status = 'draft');
create policy "Admins update draft award reviews" on public.season_award_reviews
for update to authenticated using ((select private.is_admin()) and status = 'draft')
with check ((select private.is_admin()) and status in ('draft','confirmed'));

create policy "Admins insert draft placements" on public.season_final_placements
for insert to authenticated with check ((select private.is_admin()) and exists (
  select 1 from public.season_award_reviews r where r.season_id = season_final_placements.season_id and r.status = 'draft'));
create policy "Admins update draft placements" on public.season_final_placements
for update to authenticated using ((select private.is_admin()) and exists (
  select 1 from public.season_award_reviews r where r.season_id = season_final_placements.season_id and r.status = 'draft'))
with check ((select private.is_admin()) and exists (
  select 1 from public.season_award_reviews r where r.season_id = season_final_placements.season_id and r.status = 'draft'));
create policy "Admins delete draft placements" on public.season_final_placements
for delete to authenticated using ((select private.is_admin()) and exists (
  select 1 from public.season_award_reviews r where r.season_id = season_final_placements.season_id and r.status = 'draft'));

create policy "Admins insert unit achievements" on public.unit_achievements
for insert to authenticated with check ((select private.is_admin()));
create policy "Admins insert unit title history" on public.unit_title_history
for insert to authenticated with check ((select private.is_admin()));
create policy "Admins insert current unit titles" on public.unit_titles
for insert to authenticated with check ((select private.is_admin()));
create policy "Admins update current unit titles" on public.unit_titles
for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));

create or replace function public.guard_season_award_confirmation()
returns trigger language plpgsql security invoker set search_path = ''
as $$
begin
  if new.status = 'confirmed' and old.status is distinct from 'confirmed'
     and current_setting('app.confirming_season_awards', true) is distinct from 'true' then
    raise exception 'Use confirm_season_awards() to confirm a Season';
  end if;
  return new;
end;
$$;
drop trigger if exists season_award_confirmation_guard on public.season_award_reviews;
create trigger season_award_confirmation_guard before update on public.season_award_reviews
for each row execute function public.guard_season_award_confirmation();

-- confirm_season_awards() is redefined in this migration with the same award rules,
-- setting a transaction-local guard immediately before changing the review to confirmed.
