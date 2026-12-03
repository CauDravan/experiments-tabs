
    create policy "Admins can read CSV imports"
      on storage.objects
      for select
      to authenticated
      using (
        bucket_id = 'csv-imports'
        and (select private.is_admin())
      );

    create policy "Admins can upload CSV imports"
      on storage.objects
      for insert
      to authenticated
      with check (
        bucket_id = 'csv-imports'
        and storage.extension(name) = 'csv'
        and (select private.is_admin())
      );

    create policy "Admins can update CSV imports"
      on storage.objects
      for update
      to authenticated
      using (
        bucket_id = 'csv-imports'
        and (select private.is_admin())
      )
      with check (
        bucket_id = 'csv-imports'
        and storage.extension(name) = 'csv'
        and (select private.is_admin())
      );

    create policy "Admins can delete CSV imports"
      on storage.objects
      for delete
      to authenticated
      using (
        bucket_id = 'csv-imports'
        and (select private.is_admin())
      );
  ;
