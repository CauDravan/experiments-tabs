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
- The K-factor policy still needs explicit confirmation before Elo ratings are treated as official.

## Build

```bash
npm run build
npm run preview
```
