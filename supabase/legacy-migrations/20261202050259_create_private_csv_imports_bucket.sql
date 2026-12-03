
    insert into storage.buckets
      (id, name, public, file_size_limit, allowed_mime_types)
    values
      (
        'csv-imports',
        'csv-imports',
        false,
        10485760,
        array['text/csv', 'application/vnd.ms-excel', 'text/plain']
      )
    on conflict (id) do update
      set name = excluded.name,
          public = excluded.public,
          file_size_limit = excluded.file_size_limit,
          allowed_mime_types = excluded.allowed_mime_types;
  ;
