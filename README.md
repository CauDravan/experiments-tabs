# Experiments — TABS

A web dashboard for the TABS (Totally Accurate Battle Simulator) Solo Unit Tournament. It manages tournament records, all-time Elo ratings, Season awards, and CSV import history.

The website is in its long-term operation phase. The current experiment dataset has reached **SS5**, with **SS10** as the long-term target. Development is maintenance-focused: continue the experiments and change the website when a concrete issue or need appears.

## Technology

- React, TypeScript, and Vite
- Supabase Auth, PostgreSQL, Row Level Security (RLS), and private Storage
- Vercel
- PapaParse for CSV parsing

## Run locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

Set the following values in `.env.local`:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
```

Never expose a Supabase service-role key in frontend code, frontend environment variables, or Git.

Build and preview the production bundle:

```bash
npm run build
npm run preview
```

## Features

### Dashboard and Tournament

- Season overview, Round progress, Match records, and participating Units.
- Tournament results with Round filtering and Match details.
- Navigation from Round summaries to filtered Tournament views and from Match rows to Match details.
- **Terminology:** a Battle is one individual battle; a Match is a head-to-head series of up to five Battles (BO5); a Round is a stage containing Matches.
- **Round 4 — Single Match Round Robin:** every pair of participating Units plays exactly one Match. That Match may contain up to five Battles.

### Units and Elo

- Global Unit roster, Season participation, search, and Unit profiles.
- Profiles include current Elo, rated-Match count, W-D-L, Peak Elo, Elo progression, Match history, Titles, and Achievements.
- Elo is all-time and continues across Seasons; changing the Season filter does not reset ratings.
- Elo progression uses end-of-Round snapshots.
- K-factor: K=32 while either Unit has fewer than 20 rated Matches; K=20 only when both Units have at least 20 rated Matches.
- Matches with `adjudicated` or `continue` status are excluded from Elo. Their Tournament records are retained.

### Titles and Achievements

- Season award review, Final List placements, permanent Achievements, current Titles, and Title history.
- Admin confirms a completed Season before awards are granted.
- Current Title tiers: Top 1 = TM, Top 2 = FM, Top 3 = UM, remaining Final List = CM.
- A Unit holds one current highest Title. Titles can only be upgraded (CM → UM → FM → TM); shared placements are allowed. Elo does not grant Titles.

### CSV import and archive

- CSV import is available to Admins; Viewers can inspect import history.
- Supports the TABS CSV format with four side-by-side Round blocks.
- Client-side preview validates the structure, Unit references, results, statuses, BO5 limit, and Round 4 round-robin coverage.
- A database import transaction creates the Season, Rounds, participants, Matches, and audit record, then recalculates Elo. A failure rolls back the transaction.
- Original CSV files are stored in the private `csv-imports` Storage bucket. Admins can access source files and import details; Viewers cannot access private files.

## Accounts and permissions

- Email/password authentication through Supabase.
- New accounts receive the `viewer` role by default.
- Viewer/Admin authorization is enforced by database permissions and RLS. Frontend role checks only control the displayed interface.
- Viewers can inspect tournament, Unit, Elo, confirmed award, and import-history data.
- Admin-only operations include CSV import/archive and Season award review/confirmation.

## Data and security notes

- Keep database schema changes and migrations in source control.
- Sensitive write operations must validate Admin authorization in the database, not only in the frontend.
- Preserve historical Season and Match records. Do not re-import an existing Season or run a full Elo rebuild without a clear reason and a reviewed recovery plan.
- Never commit secrets or service-role credentials.

## Project status

- Current experiment progress: **SS5**.
- Long-term target: **SS10**.
- The site is intended for ongoing use; prioritize reliability and maintenance over speculative features.
- Small visual polish items may be addressed when convenient, but they are not blockers for running experiments.
