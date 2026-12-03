-- Current-state schema baseline reconstructed from the linked Supabase production catalog.
-- Snapshot date: 2026-12-03.
-- This migration creates schema objects and the static Unit catalog seed is stored separately.
-- It does not copy production Seasons, Matches, profiles, or authentication users.
-- Do not apply to the existing production project until the migration-history cutover is reviewed.

create schema if not exists private;
grant usage on schema private to authenticated;
grant usage on schema public to anon, authenticated, service_role;

set search_path = public, extensions;

create extension if not exists pgcrypto with schema extensions;
create extension if not exists "uuid-ossp" with schema extensions;

CREATE TABLE public.units (\n  id integer NOT NULL,
  name text NOT NULL,
  metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT units_name_key UNIQUE (name),
  CONSTRAINT units_pkey PRIMARY KEY (id)\n);

CREATE TABLE public.seasons (\n  id uuid DEFAULT gen_random_uuid() NOT NULL,
  season_number integer NOT NULL,
  name text NOT NULL,
  status text DEFAULT 'draft'::text NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  ended_at timestamp with time zone,
  CONSTRAINT seasons_pkey PRIMARY KEY (id),
  CONSTRAINT seasons_season_number_key UNIQUE (season_number)\n);

CREATE TABLE public.profiles (\n  id uuid NOT NULL,
  role text DEFAULT 'viewer'::text NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT profiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE,
  CONSTRAINT profiles_pkey PRIMARY KEY (id),
  CONSTRAINT profiles_role_check CHECK (role = ANY (ARRAY['viewer'::text, 'admin'::text]))\n);

CREATE TABLE public.rounds (\n  id uuid DEFAULT gen_random_uuid() NOT NULL,
  season_id uuid NOT NULL,
  round_number integer NOT NULL,
  name text NOT NULL,
  format text,
  status text DEFAULT 'pending'::text NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT rounds_pkey PRIMARY KEY (id),
  CONSTRAINT rounds_season_id_fkey FOREIGN KEY (season_id) REFERENCES seasons(id) ON DELETE CASCADE,
  CONSTRAINT rounds_season_id_round_number_key UNIQUE (season_id, round_number)\n);

CREATE TABLE public.season_units (\n  season_id uuid NOT NULL,
  unit_id integer NOT NULL,
  status text DEFAULT 'participating'::text NOT NULL,
  CONSTRAINT season_units_pkey PRIMARY KEY (season_id, unit_id),
  CONSTRAINT season_units_season_id_fkey FOREIGN KEY (season_id) REFERENCES seasons(id) ON DELETE CASCADE,
  CONSTRAINT season_units_unit_id_fkey FOREIGN KEY (unit_id) REFERENCES units(id)\n);

CREATE TABLE public.matches (\n  id uuid DEFAULT gen_random_uuid() NOT NULL,
  round_id uuid NOT NULL,
  unit_a_id integer NOT NULL,
  unit_b_id integer NOT NULL,
  win_a integer DEFAULT 0 NOT NULL,
  draw integer DEFAULT 0 NOT NULL,
  win_b integer DEFAULT 0 NOT NULL,
  quantity_a integer,
  quantity_b integer,
  winner_unit_id integer,
  status text DEFAULT 'pending'::text NOT NULL,
  source_row integer,
  raw_data jsonb DEFAULT '{}'::jsonb NOT NULL,
  notes text,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  result smallint,
  pass_id integer,
  CONSTRAINT matches_check CHECK (unit_a_id <> unit_b_id),
  CONSTRAINT matches_check1 CHECK (winner_unit_id IS NULL OR winner_unit_id = unit_a_id OR winner_unit_id = unit_b_id),
  CONSTRAINT matches_draw_check CHECK (draw >= 0),
  CONSTRAINT matches_pass_id_fkey FOREIGN KEY (pass_id) REFERENCES units(id),
  CONSTRAINT matches_pass_id_participant_check CHECK (pass_id IS NULL OR pass_id = unit_a_id OR pass_id = unit_b_id),
  CONSTRAINT matches_pkey PRIMARY KEY (id),
  CONSTRAINT matches_quantity_a_check CHECK (quantity_a > 0),
  CONSTRAINT matches_quantity_b_check CHECK (quantity_b > 0),
  CONSTRAINT matches_result_check CHECK (result IS NULL OR (result = ANY (ARRAY[0, 1, 2]))),
  CONSTRAINT matches_round_id_fkey FOREIGN KEY (round_id) REFERENCES rounds(id) ON DELETE CASCADE,
  CONSTRAINT matches_unit_a_id_fkey FOREIGN KEY (unit_a_id) REFERENCES units(id),
  CONSTRAINT matches_unit_b_id_fkey FOREIGN KEY (unit_b_id) REFERENCES units(id),
  CONSTRAINT matches_win_a_check CHECK (win_a >= 0),
  CONSTRAINT matches_win_b_check CHECK (win_b >= 0),
  CONSTRAINT matches_winner_unit_id_fkey FOREIGN KEY (winner_unit_id) REFERENCES units(id)\n);

CREATE TABLE public.csv_imports (\n  id uuid DEFAULT gen_random_uuid() NOT NULL,
  season_id uuid,
  imported_by uuid,
  file_name text NOT NULL,
  storage_path text,
  status text DEFAULT 'pending'::text NOT NULL,
  total_rows integer DEFAULT 0 NOT NULL,
  valid_rows integer DEFAULT 0 NOT NULL,
  error_rows integer DEFAULT 0 NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT csv_imports_imported_by_fkey FOREIGN KEY (imported_by) REFERENCES auth.users(id),
  CONSTRAINT csv_imports_pkey PRIMARY KEY (id),
  CONSTRAINT csv_imports_season_id_fkey FOREIGN KEY (season_id) REFERENCES seasons(id)\n);

CREATE TABLE public.unit_ratings (\n  unit_id integer NOT NULL,
  rating numeric(12,6) DEFAULT 1000 NOT NULL,
  rated_matches integer DEFAULT 0 NOT NULL,
  wins integer DEFAULT 0 NOT NULL,
  draws numeric(12,2) DEFAULT 0 NOT NULL,
  losses integer DEFAULT 0 NOT NULL,
  peak_rating numeric(12,6) DEFAULT 1000 NOT NULL,
  is_provisional boolean DEFAULT true NOT NULL,
  model_version text DEFAULT 'match-round-v2-k32-20'::text NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT unit_ratings_pkey PRIMARY KEY (unit_id),
  CONSTRAINT unit_ratings_unit_id_fkey FOREIGN KEY (unit_id) REFERENCES units(id) ON DELETE CASCADE\n);

CREATE TABLE public.elo_history (\n  id uuid DEFAULT gen_random_uuid() NOT NULL,
  unit_id integer NOT NULL,
  season_id uuid NOT NULL,
  round_id uuid NOT NULL,
  rating_before numeric(12,6) NOT NULL,
  rating_after numeric(12,6) NOT NULL,
  delta numeric(12,6) NOT NULL,
  rated_matches_in_round integer NOT NULL,
  total_rated_matches integer NOT NULL,
  wins_in_round integer DEFAULT 0 NOT NULL,
  draws_in_round numeric(12,2) DEFAULT 0 NOT NULL,
  losses_in_round integer DEFAULT 0 NOT NULL,
  is_provisional boolean NOT NULL,
  model_version text DEFAULT 'match-round-v1-k32-20'::text NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT elo_history_pkey PRIMARY KEY (id),
  CONSTRAINT elo_history_round_id_fkey FOREIGN KEY (round_id) REFERENCES rounds(id) ON DELETE CASCADE,
  CONSTRAINT elo_history_season_id_fkey FOREIGN KEY (season_id) REFERENCES seasons(id) ON DELETE CASCADE,
  CONSTRAINT elo_history_unit_id_fkey FOREIGN KEY (unit_id) REFERENCES units(id) ON DELETE CASCADE,
  CONSTRAINT elo_history_unit_id_round_id_key UNIQUE (unit_id, round_id)\n);

CREATE TABLE public.elo_match_results (\n  match_id uuid NOT NULL,
  season_id uuid NOT NULL,
  round_id uuid NOT NULL,
  rating_a_before numeric(12,6) NOT NULL,
  rating_b_before numeric(12,6) NOT NULL,
  expected_a numeric(12,10) NOT NULL,
  actual_a numeric(12,10) NOT NULL,
  k_factor integer NOT NULL,
  delta_a numeric(12,6) NOT NULL,
  delta_b numeric(12,6) NOT NULL,
  counted boolean NOT NULL,
  exclusion_reason text,
  model_version text DEFAULT 'match-round-v1-k32-20'::text NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT elo_match_results_match_id_fkey FOREIGN KEY (match_id) REFERENCES matches(id) ON DELETE CASCADE,
  CONSTRAINT elo_match_results_pkey PRIMARY KEY (match_id),
  CONSTRAINT elo_match_results_round_id_fkey FOREIGN KEY (round_id) REFERENCES rounds(id) ON DELETE CASCADE,
  CONSTRAINT elo_match_results_season_id_fkey FOREIGN KEY (season_id) REFERENCES seasons(id) ON DELETE CASCADE\n);

CREATE TABLE public.unresolved_records (\n  id uuid DEFAULT gen_random_uuid() NOT NULL,
  import_id uuid NOT NULL,
  season_id uuid NOT NULL,
  round_number smallint NOT NULL,
  source_row integer NOT NULL,
  reason text NOT NULL,
  raw_data jsonb DEFAULT '{}'::jsonb NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT unresolved_records_import_id_fkey FOREIGN KEY (import_id) REFERENCES csv_imports(id) ON DELETE CASCADE,
  CONSTRAINT unresolved_records_import_id_round_number_source_row_key UNIQUE (import_id, round_number, source_row),
  CONSTRAINT unresolved_records_pkey PRIMARY KEY (id),
  CONSTRAINT unresolved_records_round_number_check CHECK (round_number >= 1 AND round_number <= 4),
  CONSTRAINT unresolved_records_season_id_fkey FOREIGN KEY (season_id) REFERENCES seasons(id) ON DELETE CASCADE,
  CONSTRAINT unresolved_records_source_row_check CHECK (source_row > 0)\n);

CREATE TABLE private.csv_import_stage (\n  import_id uuid NOT NULL,
  ordinal integer NOT NULL,
  payload jsonb NOT NULL,
  CONSTRAINT csv_import_stage_pkey PRIMARY KEY (import_id, ordinal)\n);

CREATE INDEX idx_csv_imports_imported_by ON public.csv_imports USING btree (imported_by);

CREATE INDEX idx_csv_imports_season_id ON public.csv_imports USING btree (season_id);

CREATE INDEX idx_elo_history_season_id ON public.elo_history USING btree (season_id);

CREATE INDEX idx_elo_history_round_id ON public.elo_history USING btree (round_id);

CREATE INDEX idx_elo_match_results_season_id ON public.elo_match_results USING btree (season_id);

CREATE INDEX idx_elo_match_results_round_id ON public.elo_match_results USING btree (round_id);

CREATE UNIQUE INDEX unique_match_pair_per_round ON public.matches USING btree (round_id, LEAST(unit_a_id, unit_b_id), GREATEST(unit_a_id, unit_b_id));

CREATE INDEX idx_matches_unit_a_id ON public.matches USING btree (unit_a_id);

CREATE INDEX idx_matches_unit_b_id ON public.matches USING btree (unit_b_id);

CREATE INDEX idx_matches_winner_unit_id ON public.matches USING btree (winner_unit_id);

CREATE INDEX idx_season_units_unit_id ON public.season_units USING btree (unit_id);

CREATE INDEX unresolved_records_season_round_idx ON public.unresolved_records USING btree (season_id, round_number, source_row);

CREATE OR REPLACE FUNCTION private.is_admin()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
    select exists (
        select 1
        from public.profiles
        where id = (select auth.uid())
          and role = 'admin'
    );
$function$
;

CREATE OR REPLACE FUNCTION private.import_csv_season(p_import_id uuid, p_season_number integer, p_season_name text, p_rows jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'private'
AS $function$
declare v_import public.csv_imports%rowtype; v_season_id uuid; v_round_id uuid; v_round_ids uuid[]:=array[]::uuid[]; v_count int; v_units int; v_round_count int; v_bad int; v_i int; v_format text;
begin
 select * into v_import from public.csv_imports where id=p_import_id for update;
 if not found then raise exception 'CSV import record not found'; end if;
 if v_import.status<>'uploaded' or v_import.season_id is not null then raise exception 'Import is not in an importable state'; end if;
 if exists(select 1 from public.seasons where season_number=p_season_number) then raise exception 'Season number already exists'; end if;
 if jsonb_typeof(p_rows)<>'array' then raise exception 'CSV payload must be an array'; end if;
 select count(*) into v_count from jsonb_array_elements(p_rows);
 if v_count<>187 then raise exception 'Expected 187 matches, received %',v_count; end if;
 for v_i in 1..4 loop
  select count(*) into v_round_count from jsonb_array_elements(p_rows) e where (e->>'round_number')::int=v_i;
  if v_round_count<>(case v_i when 1 then 66 when 2 then 33 when 3 then 33 else 55 end) then raise exception 'Unexpected count for Round %',v_i; end if;
 end loop;
 select count(*) into v_bad from jsonb_array_elements(p_rows) e
 left join public.units ua on ua.id=(e->>'ida')::int left join public.units ub on ub.id=(e->>'idb')::int
 where ua.id is null or ub.id is null or lower(ua.name)<>lower(e->>'unit_a_name') or lower(ub.name)<>lower(e->>'unit_b_name')
 or (e->>'ida')::int=(e->>'idb')::int or coalesce(e->>'status','')=''
 or coalesce(e->>'quantity_a','') !~ '^[1-9][0-9]*$' or coalesce(e->>'quantity_b','') !~ '^[1-9][0-9]*$'
 or coalesce(e->>'win_a','') !~ '^[0-9]+$' or coalesce(e->>'draw','') !~ '^[0-9]+$' or coalesce(e->>'win_b','') !~ '^[0-9]+$'
 or (nullif(e->>'winner','') is not null and (e->>'winner')::int not in ((e->>'ida')::int,(e->>'idb')::int));
 if v_bad>0 then raise exception 'CSV validation failed for % rows',v_bad; end if;
 select count(distinct unit_id) into v_units from (select (e->>'ida')::int unit_id from jsonb_array_elements(p_rows) e union select (e->>'idb')::int from jsonb_array_elements(p_rows) e) s;
 if v_units<>132 then raise exception 'Expected 132 season units, received %',v_units; end if;
 insert into public.seasons(season_number,name,status) values(p_season_number,p_season_name,'completed') returning id into v_season_id;
 for v_i in 1..4 loop
  v_format:=case v_i when 1 then 'BO5' when 2 then 'BO5' when 3 then 'Group stage — BO5' else 'Full Round Robin — single Battle' end;
  insert into public.rounds(season_id,round_number,name,format,status) values(v_season_id,v_i,'Round '||v_i,v_format,'completed') returning id into v_round_id;
  v_round_ids:=array_append(v_round_ids,v_round_id);
 end loop;
 insert into public.season_units(season_id,unit_id,status)
 select v_season_id,unit_id,'participating' from (select (e->>'ida')::int unit_id from jsonb_array_elements(p_rows) e union select (e->>'idb')::int from jsonb_array_elements(p_rows) e) s order by unit_id;
 insert into public.matches(round_id,unit_a_id,unit_b_id,win_a,draw,win_b,quantity_a,quantity_b,winner_unit_id,status,source_row,raw_data)
 select v_round_ids[(e->>'round_number')::int],(e->>'ida')::int,(e->>'idb')::int,(e->>'win_a')::int,(e->>'draw')::int,(e->>'win_b')::int,
 (e->>'quantity_a')::int,(e->>'quantity_b')::int,nullif(e->>'winner','')::int,e->>'status',(e->>'source_row')::int,e
 from jsonb_array_elements(p_rows) e order by (e->>'round_number')::int,(e->>'source_row')::int;
 update public.csv_imports set season_id=v_season_id,status='imported' where id=p_import_id;
 return jsonb_build_object('season_id',v_season_id,'season_number',p_season_number,'matches_imported',v_count,'units_in_season',v_units,'rounds_imported',4,'import_status','imported');
end;$function$
;

CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
    insert into public.profiles (id, role)
    values (new.id, 'viewer');
    return new;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.import_tabs_season(p_file_name text, p_rows jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$
;

CREATE OR REPLACE FUNCTION public.import_tabs_season_validated(p_file_name text, p_rows jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_round jsonb; v_match jsonb; v_unresolved jsonb;
  v_round_number integer; v_unit_a integer; v_unit_b integer;
  v_win_a integer; v_draw integer; v_win_b integer;
  v_result smallint; v_pass_id integer; v_status text;
  v_legacy_matches jsonb; v_legacy_rows jsonb := '[]'::jsonb;
  v_legacy_match jsonb; v_import_result jsonb;
  v_season_id uuid; v_import_id uuid; v_round_id uuid;
  v_match_count integer; v_pair_count integer; v_unit_count integer;
  v_total integer := 0; v_unresolved_count integer := 0;
BEGIN
  IF auth.uid() IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'
  ) THEN
    RAISE EXCEPTION 'Only administrators can import a Season' USING ERRCODE = '42501';
  END IF;
  IF p_file_name IS NULL OR length(trim(p_file_name)) = 0 THEN
    RAISE EXCEPTION 'CSV file name is required';
  END IF;
  IF jsonb_typeof(p_rows) <> 'array' OR jsonb_array_length(p_rows) <> 4 THEN
    RAISE EXCEPTION 'CSV must contain exactly four Round blocks';
  END IF;
  IF EXISTS (SELECT 1 FROM public.csv_imports WHERE lower(file_name) = lower(trim(p_file_name))) THEN
    RAISE EXCEPTION 'This CSV file name has already been imported';
  END IF;

  FOR v_round_number IN 1..4 LOOP
    v_round := p_rows -> (v_round_number - 1);
    IF jsonb_typeof(coalesce(v_round -> 'matches','[]'::jsonb)) <> 'array'
       OR jsonb_typeof(coalesce(v_round -> 'unresolved_records','[]'::jsonb)) <> 'array' THEN
      RAISE EXCEPTION 'Round % must contain matches and unresolved_records arrays',v_round_number;
    END IF;
    IF jsonb_array_length(coalesce(v_round -> 'matches','[]'::jsonb)) = 0
       AND jsonb_array_length(coalesce(v_round -> 'unresolved_records','[]'::jsonb)) = 0 THEN
      RAISE EXCEPTION 'Round % contains no Match or unresolved record',v_round_number;
    END IF;

    v_legacy_matches := '[]'::jsonb;
    FOR v_match IN SELECT value FROM jsonb_array_elements(coalesce(v_round -> 'matches','[]'::jsonb))
    LOOP
      v_unit_a := nullif(v_match ->> 'unit_a_id','')::integer;
      v_unit_b := nullif(v_match ->> 'unit_b_id','')::integer;
      v_win_a := nullif(v_match ->> 'win_a','')::integer;
      v_draw := nullif(v_match ->> 'draw','')::integer;
      v_win_b := nullif(v_match ->> 'win_b','')::integer;
      v_status := lower(coalesce(v_match ->> 'status',''));

      IF v_unit_a IS NULL OR v_unit_b IS NULL OR v_unit_a = v_unit_b
         OR v_win_a IS NULL OR v_draw IS NULL OR v_win_b IS NULL
         OR v_win_a < 0 OR v_draw < 0 OR v_win_b < 0
         OR v_win_a + v_draw + v_win_b > 5 THEN
        RAISE EXCEPTION 'Invalid Unit IDs or BO5 score (Round %, row %)',v_round_number,v_match ->> 'source_row';
      END IF;
      IF NOT EXISTS(SELECT 1 FROM public.units WHERE id=v_unit_a)
         OR NOT EXISTS(SELECT 1 FROM public.units WHERE id=v_unit_b) THEN
        RAISE EXCEPTION 'Unknown Unit ID (Round %, row %)',v_round_number,v_match ->> 'source_row';
      END IF;
      IF v_status NOT IN ('normal','continue','adjudicated','void') THEN
        RAISE EXCEPTION 'Invalid Match status %',v_status;
      END IF;

      v_result := coalesce(nullif(v_match ->> 'result','')::smallint,
        CASE WHEN v_win_a > v_win_b THEN 0 WHEN v_win_a = v_win_b THEN 1 ELSE 2 END);
      IF v_result < 0 OR v_result > 2 THEN
        RAISE EXCEPTION 'Result must be 0, 1 or 2 (Round %, row %)',v_round_number,v_match ->> 'source_row';
      END IF;
      IF (v_result=0 AND v_win_a<=v_win_b) OR (v_result=1 AND v_win_a<>v_win_b)
         OR (v_result=2 AND v_win_a>=v_win_b) THEN
        RAISE EXCEPTION 'Result does not match WinA/WinB (Round %, row %)',v_round_number,v_match ->> 'source_row';
      END IF;

      v_pass_id := coalesce(nullif(v_match ->> 'pass_id','')::integer,
                            nullif(v_match ->> 'winner_unit_id','')::integer);
      IF v_pass_id IS NOT NULL AND v_pass_id NOT IN (v_unit_a,v_unit_b) THEN
        RAISE EXCEPTION 'PassID must be one of the participants (Round %, row %)',v_round_number,v_match ->> 'source_row';
      END IF;

      v_legacy_match := jsonb_build_object(
        'unit_a_id',v_unit_a,'unit_b_id',v_unit_b,
        'win_a',v_win_a,'draw',v_draw,'win_b',v_win_b,
        'quantity_a',v_match -> 'quantity_a','quantity_b',v_match -> 'quantity_b',
        'winner_unit_id',v_pass_id,
        'status',CASE WHEN v_status IN ('continue','void') THEN 'adjudicated' ELSE v_status END,
        'source_row',v_match -> 'source_row','raw_data',coalesce(v_match -> 'raw_data','{}'::jsonb)
      );
      v_legacy_matches := v_legacy_matches || jsonb_build_array(v_legacy_match);
      v_total := v_total + 1;
    END LOOP;

    FOR v_unresolved IN SELECT value FROM jsonb_array_elements(coalesce(v_round -> 'unresolved_records','[]'::jsonb))
    LOOP
      IF nullif(v_unresolved ->> 'source_row','') IS NULL
         OR nullif(v_unresolved ->> 'reason','') IS NULL
         OR jsonb_typeof(coalesce(v_unresolved -> 'raw_data','{}'::jsonb)) <> 'object' THEN
        RAISE EXCEPTION 'Invalid unresolved record in Round %',v_round_number;
      END IF;
      v_unresolved_count := v_unresolved_count + 1;
    END LOOP;

    v_legacy_rows := v_legacy_rows || jsonb_build_array(
      jsonb_build_object('round_number',v_round_number,'matches',v_legacy_matches)
    );
  END LOOP;

  SELECT count(DISTINCT m::text),
         count(DISTINCT least((m ->> 'unit_a_id')::integer,(m ->> 'unit_b_id')::integer)::text
                      || ':' || greatest((m ->> 'unit_a_id')::integer,(m ->> 'unit_b_id')::integer)::text),
         count(DISTINCT u.unit_id)
    INTO v_match_count,v_pair_count,v_unit_count
  FROM jsonb_array_elements(coalesce(p_rows -> 3 -> 'matches','[]'::jsonb)) AS mi(m)
  CROSS JOIN LATERAL (VALUES ((m ->> 'unit_a_id')::integer),((m ->> 'unit_b_id')::integer)) AS u(unit_id);
  IF v_match_count=0 OR v_match_count<>v_pair_count
     OR v_match_count<>(v_unit_count*(v_unit_count-1)/2) THEN
    RAISE EXCEPTION 'Round 4 must contain exactly one Match for every Unit pair';
  END IF;

  v_import_result := public.import_tabs_season(p_file_name,v_legacy_rows);
  v_season_id := (v_import_result ->> 'season_id')::uuid;
  v_import_id := (v_import_result ->> 'import_id')::uuid;

  FOR v_round_number IN 1..4 LOOP
    SELECT id INTO v_round_id FROM public.rounds
    WHERE season_id=v_season_id AND round_number=v_round_number;
    v_round := p_rows -> (v_round_number - 1);
    UPDATE public.rounds SET format=CASE WHEN v_round_number=4
      THEN 'Single Match Round Robin' ELSE 'BO5' END WHERE id=v_round_id;

    FOR v_match IN SELECT value FROM jsonb_array_elements(coalesce(v_round -> 'matches','[]'::jsonb))
    LOOP
      v_unit_a := (v_match ->> 'unit_a_id')::integer;
      v_unit_b := (v_match ->> 'unit_b_id')::integer;
      v_win_a := (v_match ->> 'win_a')::integer;
      v_win_b := (v_match ->> 'win_b')::integer;
      v_result := coalesce(nullif(v_match ->> 'result','')::smallint,
        CASE WHEN v_win_a>v_win_b THEN 0 WHEN v_win_a=v_win_b THEN 1 ELSE 2 END);
      v_pass_id := coalesce(nullif(v_match ->> 'pass_id','')::integer,
                            nullif(v_match ->> 'winner_unit_id','')::integer);
      v_status := lower(v_match ->> 'status');
      UPDATE public.matches SET result=v_result,pass_id=v_pass_id,winner_unit_id=v_pass_id,status=v_status
      WHERE round_id=v_round_id AND source_row=(v_match ->> 'source_row')::integer;
    END LOOP;

    FOR v_unresolved IN SELECT value FROM jsonb_array_elements(coalesce(v_round -> 'unresolved_records','[]'::jsonb))
    LOOP
      INSERT INTO public.unresolved_records(import_id,season_id,round_number,source_row,reason,raw_data)
      VALUES(v_import_id,v_season_id,v_round_number,(v_unresolved ->> 'source_row')::integer,
        v_unresolved ->> 'reason',coalesce(v_unresolved -> 'raw_data','{}'::jsonb));
    END LOOP;
  END LOOP;

  UPDATE public.csv_imports SET
    status=CASE WHEN v_unresolved_count>0 THEN 'completed_with_unresolved' ELSE 'completed' END,
    total_rows=v_total+v_unresolved_count,valid_rows=v_total,error_rows=v_unresolved_count
  WHERE id=v_import_id;
  PERFORM public.recalculate_match_elo();

  RETURN v_import_result || jsonb_build_object('unresolved',v_unresolved_count);
END;
$function$
;

CREATE OR REPLACE FUNCTION public.recalculate_match_elo()
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  v_season record;
  v_round record;
  v_match record;
  v_rating_a numeric;
  v_rating_b numeric;
  v_count_a integer;
  v_count_b integer;
  v_k integer;
  v_expected_a numeric;
  v_actual_a numeric;
  v_delta_a numeric;
  v_rated_count integer := 0;
  v_excluded_count integer := 0;
  v_version constant text := 'match-round-v2-k32-20';
begin
  if auth.uid() is null or not private.is_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;

  -- Full deterministic rebuild; all writes are in this single transaction.
  delete from public.elo_match_results;
  delete from public.elo_history;
  delete from public.unit_ratings;

  insert into public.unit_ratings(unit_id)
  select id from public.units order by id;

  for v_season in
    select id, season_number
    from public.seasons
    order by season_number, created_at, id
  loop
    for v_round in
      select id, round_number
      from public.rounds
      where season_id = v_season.id
      order by round_number, id
    loop
      -- Every Match in a Round reads the same pre-Round ratings.
      for v_match in
        select m.*
        from public.matches m
        where m.round_id = v_round.id
        order by m.source_row nulls last, m.id
      loop
        select rating, rated_matches
        into v_rating_a, v_count_a
        from public.unit_ratings
        where unit_id = v_match.unit_a_id;

        select rating, rated_matches
        into v_rating_b, v_count_b
        from public.unit_ratings
        where unit_id = v_match.unit_b_id;

        v_expected_a := 1 / (1 + power(10::numeric, (v_rating_b - v_rating_a) / 400));

        if lower(coalesce(v_match.status, '')) ~ '(void|crash|invalid|adjudicat|theoretical|continue)' then
          insert into public.elo_match_results (
            match_id, season_id, round_id, rating_a_before, rating_b_before,
            expected_a, actual_a, k_factor, delta_a, delta_b, counted,
            exclusion_reason, model_version, created_at
          ) values (
            v_match.id, v_season.id, v_round.id, v_rating_a, v_rating_b,
            v_expected_a, 0, 0, 0, 0, false,
            'Excluded status: ' || v_match.status, v_version, now()
          );
          v_excluded_count := v_excluded_count + 1;
          continue;
        end if;

        if (coalesce(v_match.win_a, 0) + coalesce(v_match.draw, 0) + coalesce(v_match.win_b, 0)) <= 0 then
          insert into public.elo_match_results (
            match_id, season_id, round_id, rating_a_before, rating_b_before,
            expected_a, actual_a, k_factor, delta_a, delta_b, counted,
            exclusion_reason, model_version, created_at
          ) values (
            v_match.id, v_season.id, v_round.id, v_rating_a, v_rating_b,
            v_expected_a, 0, 0, 0, 0, false,
            'No recorded battle outcome', v_version, now()
          );
          v_excluded_count := v_excluded_count + 1;
          continue;
        end if;

        v_k := case when v_count_a < 20 or v_count_b < 20 then 32 else 20 end;
        v_actual_a :=
          (v_match.win_a + 0.5 * v_match.draw)::numeric /
          (v_match.win_a + v_match.draw + v_match.win_b);
        v_delta_a := v_k * (v_actual_a - v_expected_a);

        insert into public.elo_match_results (
          match_id, season_id, round_id, rating_a_before, rating_b_before,
          expected_a, actual_a, k_factor, delta_a, delta_b, counted,
          exclusion_reason, model_version, created_at
        ) values (
          v_match.id, v_season.id, v_round.id, v_rating_a, v_rating_b,
          v_expected_a, v_actual_a, v_k, v_delta_a, -v_delta_a, true,
          null, v_version, now()
        );
        v_rated_count := v_rated_count + 1;
      end loop;

      -- Store per-Round history. W/D/L counters classify the Match by
      -- comparing Battle wins; Elo score itself still uses Win/Draw/Loss totals.
      with per_unit as (
        select unit_id,
          sum(delta) as delta,
          sum(rated_matches) as rated_matches,
          sum(wins) as wins,
          sum(draws) as draws,
          sum(losses) as losses
        from (
          select m.unit_a_id as unit_id,
            sum(r.delta_a) as delta,
            count(*) filter (where r.counted) as rated_matches,
            sum(case when r.counted and m.win_a > m.win_b then 1 else 0 end) as wins,
            sum(case when r.counted and m.win_a = m.win_b then 1.0 else 0 end) as draws,
            sum(case when r.counted and m.win_a < m.win_b then 1 else 0 end) as losses
          from public.elo_match_results r
          join public.matches m on m.id = r.match_id
          where r.round_id = v_round.id
          group by m.unit_a_id

          union all

          select m.unit_b_id as unit_id,
            sum(r.delta_b) as delta,
            count(*) filter (where r.counted) as rated_matches,
            sum(case when r.counted and m.win_b > m.win_a then 1 else 0 end) as wins,
            sum(case when r.counted and m.win_b = m.win_a then 1.0 else 0 end) as draws,
            sum(case when r.counted and m.win_b < m.win_a then 1 else 0 end) as losses
          from public.elo_match_results r
          join public.matches m on m.id = r.match_id
          where r.round_id = v_round.id
          group by m.unit_b_id
        ) side_rows
        group by unit_id
      )
      insert into public.elo_history (
        unit_id, season_id, round_id, rating_before, rating_after, delta,
        rated_matches_in_round, total_rated_matches, wins_in_round,
        draws_in_round, losses_in_round, is_provisional, model_version
      )
      select
        p.unit_id, v_season.id, v_round.id, ur.rating,
        ur.rating + p.delta, p.delta, p.rated_matches,
        ur.rated_matches + p.rated_matches, p.wins, p.draws, p.losses,
        (ur.rated_matches + p.rated_matches) < 20, v_version
      from per_unit p
      join public.unit_ratings ur on ur.unit_id = p.unit_id;

      -- Apply the summed Round delta simultaneously to every participating Unit.
      with per_unit as (
        select unit_id,
          sum(delta) as delta,
          sum(rated_matches) as rated_matches,
          sum(wins) as wins,
          sum(draws) as draws,
          sum(losses) as losses
        from (
          select m.unit_a_id as unit_id,
            sum(r.delta_a) as delta,
            count(*) filter (where r.counted) as rated_matches,
            sum(case when r.counted and m.win_a > m.win_b then 1 else 0 end) as wins,
            sum(case when r.counted and m.win_a = m.win_b then 1.0 else 0 end) as draws,
            sum(case when r.counted and m.win_a < m.win_b then 1 else 0 end) as losses
          from public.elo_match_results r
          join public.matches m on m.id = r.match_id
          where r.round_id = v_round.id
          group by m.unit_a_id

          union all

          select m.unit_b_id as unit_id,
            sum(r.delta_b) as delta,
            count(*) filter (where r.counted) as rated_matches,
            sum(case when r.counted and m.win_b > m.win_a then 1 else 0 end) as wins,
            sum(case when r.counted and m.win_b = m.win_a then 1.0 else 0 end) as draws,
            sum(case when r.counted and m.win_b < m.win_a then 1 else 0 end) as losses
          from public.elo_match_results r
          join public.matches m on m.id = r.match_id
          where r.round_id = v_round.id
          group by m.unit_b_id
        ) side_rows
        group by unit_id
      )
      update public.unit_ratings ur
      set rating = ur.rating + p.delta,
          rated_matches = ur.rated_matches + p.rated_matches,
          wins = ur.wins + p.wins,
          draws = ur.draws + p.draws,
          losses = ur.losses + p.losses,
          peak_rating = greatest(ur.peak_rating, ur.rating + p.delta),
          is_provisional = (ur.rated_matches + p.rated_matches) < 20,
          model_version = v_version,
          updated_at = now()
      from per_unit p
      where ur.unit_id = p.unit_id;
    end loop;
  end loop;

  return jsonb_build_object(
    'model_version', v_version,
    'units_rated', (select count(*) from public.unit_ratings where rated_matches > 0),
    'rated_matches', v_rated_count,
    'excluded_matches', v_excluded_count,
    'history_rows', (select count(*) from public.elo_history),
    'rounding', 'stored to 6 decimal places; full precision used during calculation'
  );
end;
$function$
;

-- Table grants mirrored from the production catalog.

grant REFERENCES, TRIGGER on table "public"."csv_imports" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, UPDATE on table "public"."csv_imports" to "authenticated";

grant REFERENCES, TRIGGER, TRUNCATE on table "public"."csv_imports" to "service_role";

grant REFERENCES, TRIGGER on table "public"."elo_history" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, UPDATE on table "public"."elo_history" to "authenticated";

grant REFERENCES, TRIGGER, TRUNCATE on table "public"."elo_history" to "service_role";

grant REFERENCES, TRIGGER on table "public"."elo_match_results" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, UPDATE on table "public"."elo_match_results" to "authenticated";

grant REFERENCES, TRIGGER, TRUNCATE on table "public"."elo_match_results" to "service_role";

grant REFERENCES, TRIGGER on table "public"."matches" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, UPDATE on table "public"."matches" to "authenticated";

grant REFERENCES, TRIGGER, TRUNCATE on table "public"."matches" to "service_role";

grant REFERENCES, TRIGGER on table "public"."profiles" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, UPDATE on table "public"."profiles" to "authenticated";

grant REFERENCES, TRIGGER, TRUNCATE on table "public"."profiles" to "service_role";

grant REFERENCES, TRIGGER on table "public"."rounds" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, UPDATE on table "public"."rounds" to "authenticated";

grant REFERENCES, TRIGGER, TRUNCATE on table "public"."rounds" to "service_role";

grant REFERENCES, TRIGGER on table "public"."season_units" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, UPDATE on table "public"."season_units" to "authenticated";

grant REFERENCES, TRIGGER, TRUNCATE on table "public"."season_units" to "service_role";

grant REFERENCES, TRIGGER on table "public"."seasons" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, UPDATE on table "public"."seasons" to "authenticated";

grant REFERENCES, TRIGGER, TRUNCATE on table "public"."seasons" to "service_role";

grant REFERENCES, TRIGGER on table "public"."unit_ratings" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, UPDATE on table "public"."unit_ratings" to "authenticated";

grant REFERENCES, TRIGGER, TRUNCATE on table "public"."unit_ratings" to "service_role";

grant REFERENCES, TRIGGER on table "public"."units" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, UPDATE on table "public"."units" to "authenticated";

grant REFERENCES, TRIGGER, TRUNCATE on table "public"."units" to "service_role";

grant SELECT on table "public"."unresolved_records" to "authenticated";

grant REFERENCES, TRIGGER, TRUNCATE on table "public"."unresolved_records" to "service_role";

-- Function grants mirrored from the production catalog.

revoke all on function private.is_admin() from public, anon, authenticated, service_role;

grant execute on function private.is_admin() to authenticated;

revoke all on function private.import_csv_season(uuid, integer, text, jsonb) from public, anon, authenticated, service_role;

revoke all on function public.handle_new_user() from public, anon, authenticated, service_role;

revoke all on function public.import_tabs_season(text, jsonb) from public, anon, authenticated, service_role;

revoke all on function public.import_tabs_season_validated(text, jsonb) from public, anon, authenticated, service_role;

grant execute on function public.import_tabs_season_validated(text, jsonb) to authenticated;

revoke all on function public.recalculate_match_elo() from public, anon, authenticated, service_role;

grant execute on function public.recalculate_match_elo() to authenticated;

-- RLS state and policies mirrored from production.

alter table public."units" enable row level security;

alter table public."seasons" enable row level security;

alter table public."profiles" enable row level security;

alter table public."rounds" enable row level security;

alter table public."season_units" enable row level security;

alter table public."matches" enable row level security;

alter table public."csv_imports" enable row level security;

alter table public."unit_ratings" enable row level security;

alter table public."elo_history" enable row level security;

alter table public."elo_match_results" enable row level security;

alter table public."unresolved_records" enable row level security;

create policy "Admins manage imports delete" on "public"."csv_imports" as permissive for DELETE to authenticated using (( SELECT private.is_admin() AS is_admin));

create policy "Admins manage imports insert" on "public"."csv_imports" as permissive for INSERT to authenticated with check (( SELECT private.is_admin() AS is_admin));

create policy "Admins manage imports update" on "public"."csv_imports" as permissive for UPDATE to authenticated using (( SELECT private.is_admin() AS is_admin)) with check (( SELECT private.is_admin() AS is_admin));

create policy "Authenticated read imports" on "public"."csv_imports" as permissive for SELECT to authenticated using (true);

create policy "Admins write elo history" on "public"."elo_history" as permissive for ALL to authenticated using (private.is_admin()) with check (private.is_admin());

create policy "Authenticated read elo history" on "public"."elo_history" as permissive for SELECT to authenticated using (true);

create policy "Admins write elo match results" on "public"."elo_match_results" as permissive for ALL to authenticated using (private.is_admin()) with check (private.is_admin());

create policy "Authenticated read elo match results" on "public"."elo_match_results" as permissive for SELECT to authenticated using (true);

create policy "Admins manage matches delete" on "public"."matches" as permissive for DELETE to authenticated using (( SELECT private.is_admin() AS is_admin));

create policy "Admins manage matches insert" on "public"."matches" as permissive for INSERT to authenticated with check (( SELECT private.is_admin() AS is_admin));

create policy "Admins manage matches update" on "public"."matches" as permissive for UPDATE to authenticated using (( SELECT private.is_admin() AS is_admin)) with check (( SELECT private.is_admin() AS is_admin));

create policy "Authenticated read matches" on "public"."matches" as permissive for SELECT to authenticated using (true);

create policy "Admins manage profiles delete" on "public"."profiles" as permissive for DELETE to authenticated using (( SELECT private.is_admin() AS is_admin));

create policy "Admins manage profiles insert" on "public"."profiles" as permissive for INSERT to authenticated with check (( SELECT private.is_admin() AS is_admin));

create policy "Admins manage profiles update" on "public"."profiles" as permissive for UPDATE to authenticated using (( SELECT private.is_admin() AS is_admin)) with check (( SELECT private.is_admin() AS is_admin));

create policy "Read own profile or admin" on "public"."profiles" as permissive for SELECT to authenticated using (((id = ( SELECT auth.uid() AS uid)) OR private.is_admin()));

create policy "Admins manage rounds delete" on "public"."rounds" as permissive for DELETE to authenticated using (( SELECT private.is_admin() AS is_admin));

create policy "Admins manage rounds insert" on "public"."rounds" as permissive for INSERT to authenticated with check (( SELECT private.is_admin() AS is_admin));

create policy "Admins manage rounds update" on "public"."rounds" as permissive for UPDATE to authenticated using (( SELECT private.is_admin() AS is_admin)) with check (( SELECT private.is_admin() AS is_admin));

create policy "Authenticated read rounds" on "public"."rounds" as permissive for SELECT to authenticated using (true);

create policy "Admins manage season units delete" on "public"."season_units" as permissive for DELETE to authenticated using (( SELECT private.is_admin() AS is_admin));

create policy "Admins manage season units insert" on "public"."season_units" as permissive for INSERT to authenticated with check (( SELECT private.is_admin() AS is_admin));

create policy "Admins manage season units update" on "public"."season_units" as permissive for UPDATE to authenticated using (( SELECT private.is_admin() AS is_admin)) with check (( SELECT private.is_admin() AS is_admin));

create policy "Authenticated read season units" on "public"."season_units" as permissive for SELECT to authenticated using (true);

create policy "Admins manage seasons delete" on "public"."seasons" as permissive for DELETE to authenticated using (( SELECT private.is_admin() AS is_admin));

create policy "Admins manage seasons insert" on "public"."seasons" as permissive for INSERT to authenticated with check (( SELECT private.is_admin() AS is_admin));

create policy "Admins manage seasons update" on "public"."seasons" as permissive for UPDATE to authenticated using (( SELECT private.is_admin() AS is_admin)) with check (( SELECT private.is_admin() AS is_admin));

create policy "Authenticated read seasons" on "public"."seasons" as permissive for SELECT to authenticated using (true);

create policy "Admins write unit ratings" on "public"."unit_ratings" as permissive for ALL to authenticated using (private.is_admin()) with check (private.is_admin());

create policy "Authenticated read unit ratings" on "public"."unit_ratings" as permissive for SELECT to authenticated using (true);

create policy "Admins manage units delete" on "public"."units" as permissive for DELETE to authenticated using (( SELECT private.is_admin() AS is_admin));

create policy "Admins manage units insert" on "public"."units" as permissive for INSERT to authenticated with check (( SELECT private.is_admin() AS is_admin));

create policy "Admins manage units update" on "public"."units" as permissive for UPDATE to authenticated using (( SELECT private.is_admin() AS is_admin)) with check (( SELECT private.is_admin() AS is_admin));

create policy "Authenticated read units" on "public"."units" as permissive for SELECT to authenticated using (true);

create policy "Authenticated read unresolved records" on "public"."unresolved_records" as permissive for SELECT to authenticated using (true);

create policy "Admins can delete CSV imports" on "storage"."objects" as permissive for DELETE to authenticated using (((bucket_id = 'csv-imports'::text) AND ( SELECT private.is_admin() AS is_admin)));

create policy "Admins can read CSV imports" on "storage"."objects" as permissive for SELECT to authenticated using (((bucket_id = 'csv-imports'::text) AND ( SELECT private.is_admin() AS is_admin)));

create policy "Admins can update CSV imports" on "storage"."objects" as permissive for UPDATE to authenticated using (((bucket_id = 'csv-imports'::text) AND ( SELECT private.is_admin() AS is_admin))) with check (((bucket_id = 'csv-imports'::text) AND (storage.extension(name) = 'csv'::text) AND ( SELECT private.is_admin() AS is_admin)));

create policy "Admins can upload CSV imports" on "storage"."objects" as permissive for INSERT to authenticated with check (((bucket_id = 'csv-imports'::text) AND (storage.extension(name) = 'csv'::text) AND ( SELECT private.is_admin() AS is_admin)));

-- Private Storage bucket for administrator CSV imports.
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('csv-imports','csv-imports',false,10485760,array['text/csv', 'application/vnd.ms-excel', 'text/plain'])
on conflict (id) do update set name=excluded.name, public=excluded.public,
 file_size_limit=excluded.file_size_limit, allowed_mime_types=excluded.allowed_mime_types;

CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION handle_new_user();
