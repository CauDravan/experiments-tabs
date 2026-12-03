# Experiments — TABS

A personal React + TypeScript dashboard for the TABS (Totally Accurate Battle Simulator) Solo Unit Tournament. It stores tournament data, tracks all-time Elo ratings, manages official Titles and Achievements, and provides an audit trail for Season CSV imports.

The website is now in its **long-term operation phase**. TABS has reached **Season 05 (SS5)**, with **Season 10 (SS10)** as the long-term target. The immediate priority is continuing the experiments; website changes will be made when a real issue or need appears.

## Stack

- React + TypeScript + Vite
- Supabase Auth, Postgres, Row Level Security (RLS), and private Storage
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

## Current functionality

### Accounts and permissions

- Supabase email/password sign-in and sign-up.
- New accounts receive the default `viewer` role through the database profile trigger.
- Viewer/Admin authorization is enforced by Supabase RLS; frontend role checks only control which UI actions are shown.
- Viewers can inspect tournament, unit, Elo, confirmed Title/Achievement, and import-history data.
- Admin-only workflows include CSV import/archive and Season award review/confirmation.

### Dashboard and tournament

- The dashboard reads Seasons, Units, Season participants, Rounds, Matches, Elo ratings, award data, and CSV import history from Supabase.
- Overview shows Season statistics, Round progress, leading Elo units, and Match records.
- Tournament view supports Round filtering and displays official Match outcomes, Unit names, quantities, winners, and adjudicated status.
- Navigation connects Round summaries to filtered Tournament views and Match rows to Match detail.
- **Terminology:** a Battle is one individual battle; a Match is a head-to-head series of up to five Battles (BO5); a Round is a stage containing Matches.
- **Round 4 is Single Match Round Robin:** every pair of participating Units plays exactly one Match, and that Match can contain up to five Battles. It is not one Battle per pair.

### Units, profiles, and Elo

- Units view lists the global roster and Season participation with Elo summary; it supports searching by Unit name or ID.
- Unit profiles show current Elo, rated Matches, W-D-L, Peak Elo, Elo progression, Match history across Seasons, and official Titles/Achievements.
- Elo progression is based on `elo_history` snapshots at the end of each Round, not individual Match points.
- Match history combines tournament and Elo result data across all Seasons.
- Elo leaderboard is **all-time**: ratings continue across Seasons and are not reset when the Season selector changes.
- The Elo UI is read-only; it does not expose the destructive full-rebuild Elo RPC.
- Confirmed K-factor policy: K=32 while either Unit has fewer than 20 rated Matches; K=20 only when both Units have at least 20 rated Matches.
- Match records with `status = adjudicated` and `status = continue` are excluded from Elo; the original Tournament records remain stored. Void and other statuses follow the Elo engine's explicit eligibility rules.

### Titles and Achievements

- Supabase stores Season award reviews, Final List placements, permanent Achievements, current Titles, and Title history.
- Admin can review the Final List, edit placements, add/remove Season participants, save a draft, and confirm a completed Season.
- Viewer can read confirmed awards but cannot edit or confirm them.
- Current Title rules: Top 1 = TM, Top 2 = FM, Top 3 = UM, remaining Final List = CM; a Unit holds one current highest Title.
- Title upgrades only: CM → UM → FM → TM. Shared placements are allowed. Elo never grants a Title.
- Historical awards are not inferred or auto-granted; Admin confirmation is required.

### CSV import and archive

- Admin-only import from the Imports tab; viewers can inspect import history but cannot upload or access private source files.
- Accepts the four side-by-side Round blocks in the TABS CSV format (11 columns per Round).
- Client preview validates headers, numeric fields, Unit IDs/names, Winner IDs, statuses, BO5 maximum, and Round 4 one-Match-per-pair round-robin coverage.
- A PostgreSQL import RPC rechecks authorization and critical validation, then creates the next Season, four Rounds, Season participants, Match rows, and import audit row in one transaction.
- Elo recalculation runs within the import transaction. If validation or Elo processing fails, the database transaction rolls back.
- Original CSV bytes are stored in the private `csv-imports` Storage bucket. The validated import RPC records the object path in `csv_imports`; failed imports trigger best-effort object cleanup.
- Import history provides per-import details, unresolved source rows, and Admin-only signed download links. Admin can attach the exact original CSV to older imports that do not yet have a Storage path.
- Re-importing a previously imported file name is blocked.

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

## Build and preview

```bash
npm run build
npm run preview
```

## Long-term project status

- Current experiment progress: **SS5**.
- Long-term target: **SS10**.
- The website is considered sufficiently useful for ongoing experiments; feature development is no longer the main activity.
- Continue running experiments and return to website development when an issue or concrete need is discovered.
- Keep changes focused, preserve historical Season data, and verify build plus Viewer/Admin permissions after relevant changes.

### Small UI polish backlog

- [ ] Add a website favicon.
- [ ] Review and complete metadata (page title, description, Open Graph metadata, and browser theme color as appropriate).
- [ ] Adjust the FM Title color so it is more visually distinct from CM.

These are minor polish items, not blockers for continuing the experiments.

## Learning goals

This is the first personal website built for a specific need with both a frontend and backend. Maintaining it is also a hands-on learning project covering frontend development, backend workflows, relational database design, authentication, authorization, data validation, deployment, and long-term maintenance.
