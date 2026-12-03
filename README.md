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
- Confirmed K-factor policy: K=32 while either Unit has fewer than 20 rated Matches; K=20 only when both Units have at least 20 rated Matches.
- **Season 01 Elo has been officially calculated and persisted in Supabase** using model `match-round-v2-k32-20`: 186 counted Matches, 1 excluded adjudicated Match, 139 Unit rating rows, 131 Units with at least one rated Match, and 242 Round-history rows. All counted Season 01 Matches used K=32.
- Elo leaderboard UI is not yet connected to the stored ratings.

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
