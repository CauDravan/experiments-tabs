grant delete on public.data_reports to authenticated;

drop policy if exists data_reports_admin_delete on public.data_reports;
create policy data_reports_admin_delete
  on public.data_reports for delete to authenticated
  using (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  ));

create or replace function public.enforce_data_report_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  recent_count integer;
begin
  select count(*) into recent_count
  from public.data_reports
  where user_id = new.user_id
    and created_at > now() - interval '1 hour';

  if recent_count >= 5 then
    raise exception 'REPORT_RATE_LIMIT: You can submit up to 5 reports per hour.'
      using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists enforce_data_report_rate_limit on public.data_reports;
create trigger enforce_data_report_rate_limit
  before insert on public.data_reports
  for each row execute function public.enforce_data_report_rate_limit();

revoke all on function public.enforce_data_report_rate_limit() from public, anon, authenticated;
