create or replace function public.get_unit_favorite_count(p_unit_id integer)
returns bigint
language sql
stable
security definer
set search_path = public
as $$
  select count(*)::bigint
  from public.user_favorites
  where unit_id = p_unit_id;
$$;

revoke all on function public.get_unit_favorite_count(integer) from public;
grant execute on function public.get_unit_favorite_count(integer) to anon, authenticated;
