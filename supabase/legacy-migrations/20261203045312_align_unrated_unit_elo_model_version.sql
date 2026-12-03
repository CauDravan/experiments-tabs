alter table public.unit_ratings
  alter column model_version set default 'match-round-v2-k32-20';

update public.unit_ratings
set model_version = 'match-round-v2-k32-20'
where model_version <> 'match-round-v2-k32-20';;
