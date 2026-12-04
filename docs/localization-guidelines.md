# Localization Guidelines — TABS Experiments

Last updated: 2026-12-04

## Product language behavior

- Supported locales: English (`en`) and Vietnamese (`vi`).
- Initial locale follows the browser language. Any Vietnamese browser language selects Vietnamese; unsupported languages fall back to English.
- A user's explicit EN/VI choice is stored in local storage and takes precedence on later visits.
- Set the document `lang` attribute to the active locale.
- All new user-facing interface copy must use a stable translation key through `useLocale().t('namespace.message')`. Do not add new string-substitution rules.

## Translation principles

1. Translate interface instructions, navigation, headings, field labels, buttons, helper text, empty states, validation, success notices and chart descriptions.
2. Preserve official game/project terms and identifiers when translation would reduce clarity.
3. Keep names and user-provided data intact. Never translate Unit names, Faction names, player names, Season identifiers, file names, CSV cell contents, Admin notes, audit reasons, IDs or values returned from the game/database.
4. Do not translate only part of a sentence. Dynamic messages must use a full sentence template with named placeholders, e.g. `t('ui.import.completed', { season, matches, units })`.
5. Avoid automatic substring replacement. Unknown strings remain unchanged and should be reported during localization review rather than guessed.
6. Keep EN and VI meaning equivalent; do not force literal translations where natural phrasing differs.

## Approved glossary

| Term | English UI | Vietnamese UI | Rule |
|---|---|---|---|
| Unit | Unit | Unit | Keep |
| Match | Match | Match | Keep |
| Battle | Battle | Battle | Keep |
| Round | Round | Round | Keep |
| Season | Season | Season | Keep |
| Elo | Elo | Elo | Keep |
| BO5 | BO5 | BO5 | Keep |
| Final List | Final List | Final List | Keep |
| Faction | Faction | Faction | Keep |
| Tournament | Tournament | Giải đấu (in prose); Tournament (as a named section where required) | Contextual |
| Title | Title | Danh hiệu | Translate UI concept; keep title codes |
| Achievement | Achievement | Thành tích | Translate UI concept |
| Rank | Rank | Hạng | Translate |
| Rating | Rating | Điểm Elo | Translate |
| Win / Draw / Loss | Win / Draw / Loss | Thắng / Hòa / Thua | Translate result labels |
| Admin / Viewer | Admin / Viewer | Admin / Viewer | Keep role names |
| CSV / Storage / Supabase | CSV / Storage / Supabase | CSV / Storage / Supabase | Keep product/technical names |
| CM / UM / FM / TM | CM / UM / FM / TM | CM / UM / FM / TM | Keep codes |
| Candidate Master / Unit Master / Faction Master / TABS Master | Same | Same | Official Title names; keep |

## Implementation rules

- Translation catalog lives in `src/i18n.tsx` and is keyed by stable IDs.
- Use placeholders for all dynamic values. Never build a translated sentence by concatenating translated fragments.
- `LocalizedTree` currently remains as a migration adapter for existing JSX. It performs exact whole-string lookups only and does not replace substrings. New components must use explicit keys; migrate legacy strings as pages are touched.
- Do not translate database errors, raw CSV content, audit reasons, names, or identifiers. Localize the surrounding UI label/message while preserving the original diagnostic detail.
- Add glossary changes here and in the catalog in the same change.

## Localization audit checklist

- [ ] Navigation, page headings, buttons, labels and descriptions in EN and VI.
- [ ] Empty, loading, error, success and validation states.
- [ ] Dynamic count/date/file-name messages use full keyed templates.
- [ ] Chart title, axes, legend, tooltip and accessible labels.
- [ ] Match detail and Tournament status labels.
- [ ] Titles, achievements, Admin confirmation and correction workflow.
- [ ] Authentication states and role labels.
- [ ] Unit names, Season names, title codes, CSV values, notes and audit reasons remain unchanged.
- [ ] Long Vietnamese labels, table overflow, mobile sidebar and responsive layout.
- [ ] Browser detection, unsupported-language fallback and persistence after refresh.
