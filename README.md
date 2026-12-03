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
- Dashboard reads the user's role from `profiles`; only Admin sees CSV import controls.
- RLS is the actual security boundary. Hiding controls in the UI is not a substitute for database policies.
- CSV parsing currently happens locally in the browser. Persistent CSV upload and saving parsed records to Supabase are the next implementation step.
- Round 4 is Full Round Robin: each Unit fights one Battle against every other Unit.
- Elo is Match-based and Round-batched. Match records with `status = adjudicated` are excluded completely from Elo; the original Tournament result remains stored.
- The Supabase Elo RPC is implemented as a deterministic full rebuild and has passed a rollback-only Admin dry-run (186 rated matches, 1 excluded adjudicated match). The frontend is not yet connected to Elo results.
- Confirmed K-factor policy: K=32 while either Unit has fewer than 20 rated Matches; K=20 only when both Units have at least 20 rated Matches. Season 01 currently has at most 14 rated Matches per Unit, so all eligible Season 01 Matches use K=32.
- Official Elo ratings have not yet been persisted.

## Build

```bash
npm run build
npm run preview
```
