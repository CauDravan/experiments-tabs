-- Fix Round 4 count: the lateral participant expansion yields two rows per Match.
-- Count distinct Match payloads while independently counting distinct pairings and Units.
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

