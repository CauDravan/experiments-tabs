-- Public visitors may read only the fields required for the public experiment pages.
-- RLS remains enabled; internal import, profile and award-review data stay private.

grant select (id, name, season_number, status, created_at, ended_at) on public.seasons to anon;
create policy "Public read seasons" on public.seasons for select to anon using (true);

grant select (id, name, metadata, created_at) on public.units to anon;
create policy "Public read units" on public.units for select to anon using (true);

grant select (season_id, unit_id, status) on public.season_units to anon;
create policy "Public read season units" on public.season_units for select to anon using (true);

grant select (id, season_id, round_number, name, format, status, created_at) on public.rounds to anon;
create policy "Public read rounds" on public.rounds for select to anon using (true);

grant select (id, round_id, unit_a_id, unit_b_id, win_a, draw, win_b, quantity_a, quantity_b, winner_unit_id, status, source_row, notes, created_at, result, pass_id) on public.matches to anon;
create policy "Public read matches" on public.matches for select to anon using (true);

grant select (unit_id, rating, rated_matches, wins, draws, losses, peak_rating, is_provisional, model_version, updated_at) on public.unit_ratings to anon;
create policy "Public read unit ratings" on public.unit_ratings for select to anon using (true);

grant select (id, unit_id, season_id, round_id, rating_before, rating_after, delta, total_rated_matches, is_provisional, created_at) on public.elo_history to anon;
create policy "Public read elo history" on public.elo_history for select to anon using (true);

grant select (match_id, delta_a, delta_b, counted) on public.elo_match_results to anon;
create policy "Public read elo match results" on public.elo_match_results for select to anon using (true);

grant select (unit_id, title_code, achieved_season_id, achieved_placement, awarded_at) on public.unit_titles to anon;
create policy "Public read unit titles" on public.unit_titles for select to anon using (true);

grant select (id, unit_id, season_id, title_code, previous_title_code, is_upgrade, placement, awarded_at) on public.unit_title_history to anon;
create policy "Public read unit title history" on public.unit_title_history for select to anon using (true);

grant select (id, unit_id, season_id, achievement_code, placement, awarded_at) on public.unit_achievements to anon;
create policy "Public read unit achievements" on public.unit_achievements for select to anon using (true);
