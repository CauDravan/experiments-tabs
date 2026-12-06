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


## Phase 4 — Title & Achievement System — 2026-12-03

### Business rules implemented
- Tournament placement awards: #1 TM — TABS Master; #2 FM — Faction Master; #3 UM — Unit Master; all other Final List Units CM — Candidate Master.
- Progression: CM → UM → FM → TM. Each Unit has one current Title, never downgrades, and only upgrades when a higher Title is earned.
- Achievements are separate permanent Season records: Champion, Runner-up, Third Place, Final List.
- Elo never awards or changes Titles.
- Shared placement is supported by assigning the same placement number to multiple Units. No automatic tie-breaker is applied.
- No historical Season is auto-awarded. Admin must review and confirm each completed Season.

### Database
- Added `season_award_reviews` and `season_final_placements` for the Admin draft/review workflow.
- Added `unit_achievements` for permanent Tournament achievements.
- Added `unit_titles` for one current highest Title per Unit.
- Added `unit_title_history` for per-Season award and upgrade audit.
- Added `confirm_season_awards(uuid,text)` as a SECURITY INVOKER transaction that awards achievements, records title qualification, updates current Title only on upgrade, and locks the review as confirmed.
- RLS enabled on all five tables. Authenticated users can read; only Admin can edit drafts or award records. Confirmed review placements are locked; Achievement and Title history are append-only.

### UI
- Added Titles navigation page visible to Viewer and Admin.
- Admin can review the Final List for a selected Season, edit placement numbers, add/remove Season roster Units, save a draft, and confirm awards for completed Seasons.
- Round 4 participants are prefilled as Final List candidates; Admin must verify the list and add any qualifying Bye Unit not represented in Round 4 Match records.
- Viewer can view current Title holders and confirmed Tournament Achievements but cannot edit or confirm.
- Unit Profile now loads Current Title, Title History, and Tournament Achievements.

### Verification
- Supabase migration applied successfully.
- RLS enabled on all five new tables.
- Confirmation RPC verified with an Admin-context dry-run inside a transaction and rolled back. The test returned one achievement and one Title upgrade; subsequent count query confirmed no review, placement, achievement, or Title rows persisted.
- Vercel Preview build completed READY on `feature/ui-dark-esports`.
- Still requires manual browser testing of Admin draft/confirmation and Viewer read-only behavior before any Season is actually awarded.


### Round 4 placement suggestions — implementation refinement
- Final List candidates are prefilled from participating Units in Round 4 Match records.
- Suggested placement is calculated from total Battle points: Win = 1, Draw = 0.5, Loss = 0.
- Shared points produce shared placement using competition ranking (e.g. 1, 1, 3), with no Elo or extra tie-break.
- Admin can edit any suggested placement and must review it before confirmation.
- Current database standings yield 11 candidates in Season 01 and 13 in Season 02. Season 01 has a shared score; Season 02 has 13 distinct scores.


## UI refinement — Overview stats and inline Titles — 2026-12-03
- The four season summary stat cards (Matches, Rounds Completed, Season Units, All-time Rated Matches) now render only on Overview, not on Tournament, Units, Elo, Titles, or Imports.
- Current confirmed Unit Titles are loaded independently of the selected Season and shown as compact inline badges beside Unit names in Overview Top Elo, Unit roster, Elo leaderboard, Match tables, Match detail, Unit Profile, and cross-Season Match History.
- Badges use the existing TM/FM/UM/CM palette and expose the full Title name on hover. Units without an officially confirmed Title show no badge.
- No Elo, Tournament, award, or permission logic changed. Preview build passed and is READY; production remains untouched.


## Phase 5 — Historical Elo completeness and Unit Profile refinement — 2026-12-06

### Implemented on `fix/elo-history-and-match-ui`
- Elo Progression keeps its existing chart and Elo/Rank toggle; no collapsible UI is introduced.
- Fetch `elo_history` in pages of 1,000 rows until the final partial page so the chart and historical Rank calculation are not silently truncated by the Supabase/PostgREST row limit.
- Fetch Unit Match History in pages as well, preserving all-time cross-Season behavior.
- Match History reads `elo_match_results.rating_a_before` and `rating_b_before`; it displays the opponent's Elo beside the opponent name and both participants' Round-start Elo alongside the BO5 score. This reflects the existing Elo rule that every Match in a Round uses the Round-start ratings.
- Move Favorites count out of Statistics and show a compact heart count under the Unit name.
- Reduce the Match Detail heading size without changing the score layout.
- Keep current Title badges adjacent to Unit names.

### Scope and verification
- No database migration, Elo formula change, Tournament data mutation, Title rule change, or RLS change.
- Vercel Preview build completed with `READY` on 2026-12-06.
- Manual visual/data verification against live SS7 history is still required before merge; Production remains unchanged.
