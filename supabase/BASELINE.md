# Supabase schema baseline

## What this is

`migrations/20261203210000_current_schema_baseline.sql` is a current-state schema snapshot reconstructed from the linked production PostgreSQL catalog on 2026-12-03. It includes:

- 12 application tables across `public` and `private`
- table constraints and 12 non-constraint indexes
- six project SQL functions and the Auth user-created trigger
- 39 RLS policies, plus the production RLS enabled/disabled state
- observed application table/function grants
- the private `csv-imports` Storage bucket and its four object policies

`seed.sql` contains the 139-row Unit catalog only. It does not contain production Seasons, Matches, CSV import history, profiles, or Auth users.

## Important migration-history cutover

The production project currently records 14 historical migration versions. Those changes are represented in the current-state baseline, so the old files are retained under `legacy-migrations/` for audit but are no longer in the active `migrations/` directory.

**Do not run `supabase db push` against production yet.** After this PR is reviewed and merged, production migration history must be reconciled deliberately: mark the 14 superseded historical versions as reverted and mark baseline version `20261203210000` as applied. This is a migration-history-only operation; it must not execute the baseline SQL against the already-provisioned production schema. The exact CLI procedure will be prepared and reviewed separately before any production action.

## Known parity note

Production has RLS enabled on all 11 `public` tables. The private table `private.csv_import_stage` currently has RLS disabled and no direct grants to `anon`, `authenticated`, or `service_role`; this baseline mirrors that observed state rather than silently changing security behavior. Review whether defense-in-depth RLS should be enabled in a separate security migration after validating the import workflow.

## Verification limits

The baseline was generated from catalog definitions (columns, constraints, indexes, functions, policies, grants, and triggers). It has not yet been replayed against an isolated PostgreSQL/Supabase instance in this environment because Docker/Podman is unavailable. Treat this PR as a review candidate, not proof of a successful clean-room restore.

For a fresh Supabase environment, apply the baseline migration and then load the static Unit catalog from `seed.sql`. Create/configure Auth users separately; new signups receive the default `viewer` profile through the Auth trigger.
