create table if not exists public.user_favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  unit_id integer not null references public.units(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, unit_id)
);

alter table public.user_favorites enable row level security;
revoke all on public.user_favorites from anon;
grant select, insert, delete on public.user_favorites to authenticated;

drop policy if exists user_favorites_select_own on public.user_favorites;
create policy user_favorites_select_own
  on public.user_favorites for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists user_favorites_insert_own on public.user_favorites;
create policy user_favorites_insert_own
  on public.user_favorites for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists user_favorites_delete_own on public.user_favorites;
create policy user_favorites_delete_own
  on public.user_favorites for delete to authenticated
  using (auth.uid() = user_id);

create table if not exists public.data_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null check (category in ('unit_data', 'match_result', 'elo_rating', 'title_achievement', 'other')),
  subject text not null check (char_length(subject) between 1 and 120),
  description text not null check (char_length(description) between 10 and 2000),
  status text not null default 'submitted' check (status in ('submitted', 'reviewing', 'resolved', 'declined')),
  admin_note text check (admin_note is null or char_length(admin_note) <= 1000),
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists data_reports_user_created_idx
  on public.data_reports(user_id, created_at desc);
create index if not exists data_reports_status_created_idx
  on public.data_reports(status, created_at desc);

alter table public.data_reports enable row level security;
revoke all on public.data_reports from anon;
grant select, insert, update on public.data_reports to authenticated;

drop policy if exists data_reports_select_own on public.data_reports;
create policy data_reports_select_own
  on public.data_reports for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists data_reports_insert_own on public.data_reports;
create policy data_reports_insert_own
  on public.data_reports for insert to authenticated
  with check (
    auth.uid() = user_id
    and status = 'submitted'
    and admin_note is null
    and reviewed_by is null
    and reviewed_at is null
  );

drop policy if exists data_reports_admin_select on public.data_reports;
create policy data_reports_admin_select
  on public.data_reports for select to authenticated
  using (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  ));

drop policy if exists data_reports_admin_update on public.data_reports;
create policy data_reports_admin_update
  on public.data_reports for update to authenticated
  using (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  ))
  with check (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  ));

create or replace function public.set_data_reports_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_data_reports_updated_at on public.data_reports;
create trigger set_data_reports_updated_at
  before update on public.data_reports
  for each row execute function public.set_data_reports_updated_at();

revoke all on function public.set_data_reports_updated_at() from public, anon, authenticated;
