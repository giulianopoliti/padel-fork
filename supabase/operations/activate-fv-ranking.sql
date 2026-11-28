-- Owner-run activation after deploying the ranking migrations and application.
-- Destination: Padel FV, bfmaqrythlwbfjuqumom.
-- Captures every existing score and resets all players to zero atomically.
-- A second activation is rejected. Categories remain assigned.
begin;
set local lock_timeout = '5s';
set local statement_timeout = '30s';

-- Validate before commit: a failed check rolls back the entire activation.
do $activation$
declare
  categories_before jsonb;
  categories_after jsonb;
begin
  -- Same lock order as activate_ranking and tournament points settlement.
  perform pg_advisory_xact_lock(41703, 1);
  lock table public.players in share row exclusive mode;

  if exists (select 1 from public.ranking_settings) then
    raise exception 'El ranking de esta base ya fue reiniciado';
  end if;
  if exists (select 1 from tournament_points_private.ranking_before_reset) then
    raise exception 'El respaldo ya contiene jugadores; revisar antes de activar';
  end if;

  select coalesce(jsonb_agg(jsonb_build_array(id, category_name, category_revision, is_categorized)
    order by id), '[]'::jsonb) into categories_before from public.players;

  perform tournament_points_private.activate_ranking('FV_LEAGUE');

  select coalesce(jsonb_agg(jsonb_build_array(id, category_name, category_revision, is_categorized)
    order by id), '[]'::jsonb) into categories_after from public.players;

  if categories_before is distinct from categories_after then
    raise exception 'Se modificaron las categorias de los jugadores; activacion cancelada';
  end if;
  if exists (select 1 from public.players where score is distinct from 0) then
    raise exception 'Quedan puntajes distintos de cero o nulos; activacion cancelada';
  end if;
  if exists (
    select 1 from public.players p
    full join tournament_points_private.ranking_before_reset b on b.player_id = p.id
    where p.id is null or b.player_id is null or p.category_name is distinct from b.category_name
  ) then
    raise exception 'El respaldo no coincide con todos los jugadores y categorias; activacion cancelada';
  end if;
end
$activation$;

select
  (select policy from public.ranking_settings) as policy,
  (select started_at from public.ranking_settings) as started_at,
  (select count(*) from public.players) as players_reset,
  (select count(*) from tournament_points_private.ranking_before_reset) as players_backed_up,
  (select count(*) from public.players where score is distinct from 0) as invalid_scores,
  (select count(*) from public.players p join tournament_points_private.ranking_before_reset b
    on b.player_id = p.id where p.category_name is distinct from b.category_name) as changed_categories;
commit;
