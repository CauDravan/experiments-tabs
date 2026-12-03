CREATE OR REPLACE FUNCTION public.import_tabs_season_with_file(
  p_file_name text,
  p_rows jsonb,
  p_storage_path text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_result jsonb;
  v_import_id uuid;
BEGIN
  IF auth.uid() IS NULL OR NOT private.is_admin() THEN
    RAISE EXCEPTION 'Only administrators can import a Season' USING ERRCODE = '42501';
  END IF;

  IF p_storage_path IS NULL
     OR p_storage_path !~ ('^' || auth.uid()::text || '/[A-Za-z0-9._-]+[.]csv$') THEN
    RAISE EXCEPTION 'CSV storage path must be a CSV object inside the current administrator folder';
  END IF;

  v_result := public.import_tabs_season_validated(p_file_name, p_rows);
  v_import_id := (v_result ->> 'import_id')::uuid;

  UPDATE public.csv_imports
  SET storage_path = p_storage_path
  WHERE id = v_import_id
    AND imported_by = auth.uid();

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Could not attach the uploaded CSV to its import audit record';
  END IF;

  RETURN v_result;
END;
$function$;

REVOKE ALL ON FUNCTION public.import_tabs_season_with_file(text, jsonb, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.import_tabs_season_with_file(text, jsonb, text) FROM anon;
GRANT EXECUTE ON FUNCTION public.import_tabs_season_with_file(text, jsonb, text) TO authenticated;
