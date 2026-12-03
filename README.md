# Experiments — TABS

A React + TypeScript dashboard for the TABS Solo Unit Tournament.

## Stack

- React + TypeScript + Vite
- Supabase Auth and Postgres
- Vercel deployment
- PapaParse for CSV parsing

## Getting started

```bash
npm install
cp .env.example .env.local
npm run dev
```

Fill in `.env.local` with the Supabase project URL and publishable key:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
```

Never put a Supabase service-role key in frontend environment variables or commit secrets.

## Current implementation

- Supabase email/password sign-in and sign-up.
- New accounts receive the default `viewer` role through the database profile trigger.
- Viewer/Admin authorization is enforced by Supabase RLS; frontend role checks only control which UI actions are shown.
- The dashboard reads Seasons, Units, Season participants, Rounds, Matches, Elo ratings, and CSV import history directly from Supabase.
- Overview shows Season statistics, Round progress, leading Elo units, and Match records.
- Tournament view supports filtering by Round and shows official Match outcomes, Unit names, quantities, winners, and adjudicated status.
- Units view lists the global roster and Season participation with Elo summary; it supports searching by Unit name or ID.
- Elo view shows the persisted leaderboard with Unit names, rating, rated Match count, W-D-L, peak rating, and provisional status. The UI is read-only; it does not expose the destructive full-rebuild Elo RPC.
- CSV import history displays the source-file audit log. A complete Admin CSV import workflow that validates and writes Match records is still pending; the current historical CSV upload record does not imply a reusable import pipeline.
- Round 4 is Single Battle Full Round Robin: each Unit fights every other participating Unit exactly once.
- Elo is Match-based and Round-batched. Match records with `status = adjudicated` are excluded completely from Elo; the original Tournament result remains stored.
- Confirmed K-factor policy: K=32 while either Unit has fewer than 20 rated Matches; K=20 only when both Units have at least 20 rated Matches.
- **Season 01 Elo has been officially calculated and persisted in Supabase** using model `match-round-v2-k32-20`: 186 counted Matches, 1 excluded adjudicated Match, 139 Unit rating rows, 131 Units with at least one rated Match, and 242 Round-history rows. All counted Season 01 Matches used K=32.

## Season 01 — Top 10 Elo

| Rank | Unit | Rating | Rated Matches | W-D-L |
| ---: | --- | ---: | ---: | --- |
| 1 | Blowdarter | 1110.912468 | 14 | 11-0-3 |
| 2 | Raptor | 1100.412754 | 14 | 10-0-4 |
| 3 | Tree Giant | 1086.904581 | 14 | 10-0-4 |
| 4 | Samurai Giant | 1082.011737 | 14 | 10-0-4 |
| 5 | Jouster | 1081.453843 | 14 | 11-0-3 |
| 6 | Ice Archer | 1070.095781 | 14 | 9-0-5 |
| 7 | Chu Ko Nu | 1064.438548 | 14 | 9-0-5 |
| 8 | Shadow Walker | 1045.236448 | 14 | 8-0-6 |
| 9 | Ice Giant | 1031.979646 | 4 | 3-0-1 |
| 10 | Tank | 1031.972867 | 4 | 3-0-1 |

## Build

```bash
npm run build
npm run preview
```


## Admin CSV import

- Admin-only import from the Imports tab; viewers see the import history but cannot upload.
- Accepts the four-side-by-side Round blocks in the TABS CSV format (11 columns per Round).
- Client preview validates headers, numeric fields, Unit IDs and names, Winner IDs, statuses, BO5 maximum of five Battles, and Round 4 one-match-per-pair round robin coverage.
- A PostgreSQL security-definer RPC rechecks authorization and critical validation, then creates the next Season, four completed Rounds, Season participants, Match rows, and import audit row in one transaction.
- The Elo recalculation runs within that transaction. If any validation or Elo step fails, the entire import rolls back.
- Re-importing a previously imported file name is blocked.
- Original CSV bytes are uploaded to the private `csv-imports` Storage bucket before the database import. The validated import RPC records the object path in the same database transaction; failed imports trigger a best-effort object cleanup.
- Import history includes per-import details, unresolved source rows, and Admin-only signed download links. Previously imported rows without `storage_path` can be backfilled by attaching the exact original CSV.
- Elo leaderboard is intentionally all-time: ratings continue across Seasons and are not reset when the Season selector changes.
