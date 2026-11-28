-- Read-only verification for FV or Elite; select the project explicitly.
-- Immediately after activation: invalid scores, missing backups/players and
-- changed categories must all be zero. Later sporting activity may legitimately
-- change active scores/categories, and newly registered players have no backup.
begin read only;
select
  now() as checked_at,
  (select count(*) from public.ranking_settings) as settings_rows,
  (select policy from public.ranking_settings) as policy,
  (select started_at from public.ranking_settings) as started_at,
  (select count(*) from public.players) as players_total,
  (select count(*) from public.players where score = 0) as zero_scores,
  (select count(*) from public.players where score is distinct from 0) as invalid_scores,
  (select count(*) from tournament_points_private.ranking_before_reset) as players_backed_up,
  (select count(*) from tournament_points_private.ranking_before_reset where score is distinct from 0) as previous_scores_reset,
  (select count(*) from public.players p left join tournament_points_private.ranking_before_reset b
    on b.player_id = p.id where b.player_id is null) as players_without_backup,
  (select count(*) from tournament_points_private.ranking_before_reset b left join public.players p
    on p.id = b.player_id where p.id is null) as backup_players_missing,
  (select count(*) from public.players p join tournament_points_private.ranking_before_reset b
    on b.player_id = p.id where p.category_name is distinct from b.category_name) as changed_categories,
  (select count(*) from public.player_tournament_history) as tournament_history_rows,
  (select count(*) from public.ranking_snapshots) as snapshot_rows,
  (select count(*) from public.match_points_couples) as match_points_rows,
  (select count(*) from public.player_recategorizations) as recategorization_rows,
  (select count(*) from public.tournament_points_settlements) as settlement_rows;
commit;
