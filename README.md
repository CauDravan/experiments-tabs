# Experiments — TABS

A local-first dashboard for the TABS Solo Unit Tournament.

## Getting started

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
npm run preview
```

## Current scope

- React + TypeScript + Vite.
- Imports the Google Sheets CSV format with four side-by-side Round blocks and a two-row header.
- CSV parsing happens locally in the browser; files are not uploaded to a server.
- Initial dashboard with round breakdown and imported-record preview.
- Round 4 is Full Round Robin with one Battle per pair.
- Elo is planned as Match-based and Round-batched; the K-factor policy is intentionally pending confirmation.
- No backend or cloud database in this first version.
