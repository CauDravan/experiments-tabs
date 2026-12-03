# TABS UI/UX Refresh — Dark Esports

## Design decision
- Theme: Dark
- Direction: Esports / competitive game analytics
- Accent: Purple / lavender
- Visual tone: confident, focused, premium; dense data remains readable.
- Keep the current React + TypeScript + Vite + Supabase architecture and all existing business logic.

## Design tokens
- App background: `#0B0A12`
- Main surface: `#12101C`
- Raised surface: `#191526`
- Borders: `#2A233B`
- Primary accent: `#9B75FF`
- Accent highlight: `#B69AFF`
- Muted text: `#938BA7`
- Positive status: `#65D6A0`
- Typography: Space Grotesk for headings, DM Sans for interface/body.

## Principles
1. Preserve all existing Supabase queries, RLS assumptions, import validation, Elo rules, and Viewer/Admin capabilities.
2. Use purple for navigation, selected states, rating emphasis, and primary actions—not every surface.
3. Maintain high contrast for data tables and clear status colors for provisional, established, adjudicated, warning, and error states.
4. Keep dense tournament data horizontally scrollable on small screens.
5. Replace the narrow mobile sidebar with a fixed bottom navigation.
6. Add visible keyboard focus and reduced-motion support.
7. Do not introduce fake data, new database requirements, or decorative imagery that competes with the stats.

## Implementation phases
### Phase 1 — Foundation (this branch)
- [x] Record the visual direction and token palette.
- [x] Add a dedicated theme stylesheet as additive overrides.
- [x] Load the theme after the existing component stylesheet.
- [x] Update browser theme color and description.
- [x] Run TypeScript and production build (Vercel Preview: READY).
- [ ] Verify auth, Viewer/Admin, imports, tables, empty/error/loading states manually.

### Phase 2 — Dashboard polish
- [ ] Refine overview hierarchy and highlight current Season context.
- [ ] Improve top Elo presentation and recent Match preview.
- [ ] Add clearer round progress and status legends where useful.

### Phase 3 — Data views
- [ ] Improve Tournament filters and match result readability.
- [ ] Improve Units and Elo leaderboard scanning, sorting affordances, and responsive table behavior.
- [ ] Improve Imports preview, validation feedback, archive actions, and detail panel.

### Phase 4 — Unit profile and system expansion
- [ ] Build Unit detail pages with rating history chart and match history.
- [ ] Add Title System presentation only after its data model and award workflow are implemented.

## Acceptance checklist
- [ ] No changes to database writes or Elo calculations as part of visual refresh.
- [ ] Viewer cannot see or invoke Admin-only import actions.
- [ ] Admin import, attach, download, and details remain functional.
- [ ] No horizontal page overflow at 320px; tables may scroll within their own containers.
- [x] Keyboard focus is visible and reduced-motion preference is respected in CSS.
- [ ] `npm run build` passes and Vercel Preview is reviewed before merge.


## Phase 2 — Linked navigation and detail views — 2026-12-03

### Implemented on this branch
- Clicking a Round in Overview opens Tournament and applies that Round filter.
- Clicking a Match row in Overview/Tournament opens a Match detail panel. The panel explicitly defines one Match as up to five Battles (BO5), and displays the recorded score, draw count, Round, status, winner, advancement and source row.
- Clicking a Unit in Units or Elo opens the Unit profile.
- Unit profile shows current/peak Elo, rated Match count, W-D-L, and Elo history loaded from `elo_history` across Seasons.
- Unit profile reserves a Title & Achievements section. It explicitly does not award a Title automatically; award workflow requires Admin confirmation of the Final List and final placement.
- Existing Viewer/Admin model remains: Viewer read-only; Admin can import. No new management mutations are introduced in this UI pass.

### Terminology
- Battle = one individual battle.
- Match = one head-to-head series of up to five Battles (BO5).
- Round = a collection/stage of Matches.
- Round 4 is Single Match Round Robin: every pair of Units meets in exactly one Match, and that Match is still BO5.
- Therefore, the UI must not describe Round 4 as one Battle per pair.

### Not yet implemented
- Persistent Title and Achievement schema, historical award review, and Admin Final List confirmation flow.
- Individual Battle-by-Battle replay/details: current Match record stores aggregate BO5 score, not a separate list of Battle records.
- Additional Admin management actions beyond the existing CSV import/archive workflow.
- Manual browser verification of the new interactions and Elo history relationship query.


## Phase 3 — Complete Unit Profile — 2026-12-03

### Implemented
- Unit Overview: current Elo, rated Match count, W-D-L, and peak Elo.
- Elo Progression: interactive SVG chart with labelled X/Y axes, Elo tick marks, hover/focus tooltip, and clickable data points.
- X axis represents chronological Season/Round update points; Y axis represents Elo rating.
- Selecting a chart point opens Tournament at the corresponding historical Season and Round.
- Match History: loads every Match involving the selected Unit across Seasons, with opponent, BO5 score, W/D/L result, Season/Round, and per-Match Elo change when the Elo result was counted.
- Selecting a Match History row opens its original Season and Match detail in Tournament.
- Titles & Achievements section remains clearly marked as awaiting official confirmation. No Title or Achievement is invented because persistent award records and Admin confirmation workflow are not present in the current schema.

### Data sources and constraints
- Elo chart uses `elo_history` (Round-level snapshots), not per-Match rating points.
- Match History joins `matches`, `rounds`, `seasons`, and the one-to-one `elo_match_results` record.
- Match score is the aggregate BO5 score stored in `matches`; individual Battle records are not available in the current schema.
- Match History is all-time across Seasons and does not follow the global Season selector.

### Verification
- Vercel Preview build required after these commits.
- Manual verification still required for cross-season RLS access, nested Supabase relationship query, tooltip keyboard behavior, and historical Match navigation.
