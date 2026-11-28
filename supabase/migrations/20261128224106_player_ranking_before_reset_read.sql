-- Read-only access to the existing backup. Deploy through owner/CI only.
-- Browsers cannot read the private schema or supply the authenticated actor.
grant select on tournament_points_private.ranking_before_reset to service_role;

create function public.get_player_ranking_before_reset(
  p_player_id uuid, p_actor_id uuid, p_tournament_id uuid default null
) returns jsonb
language plpgsql stable security invoker set search_path = '' as $$
declare actor_role text;
begin
  if p_player_id is null or p_actor_id is null then
    raise exception 'Sin permiso para consultar el puntaje anterior' using errcode = '42501';
  end if;
  select role::text into actor_role from public.users where id = p_actor_id;
  if not found then
    raise exception 'Sin permiso para consultar el puntaje anterior' using errcode = '42501';
  end if;

  if p_tournament_id is not null then
    perform tournament_points_private.assert_actor(p_tournament_id, p_actor_id);
  elsif actor_role = 'ADMIN' then
    null;
  elsif actor_role = 'ORGANIZADOR' and exists (
    select 1 from public.organization_members where user_id = p_actor_id and is_active
  ) then
    null;
  elsif actor_role = 'CLUB' and exists (
    select 1 from public.players p join public.clubes c on c.id = p.club_id
    where p.id = p_player_id and c.user_id = p_actor_id
  ) then
    null;
  else
    raise exception 'Sin permiso para consultar el puntaje anterior' using errcode = '42501';
  end if;

  return (
    select jsonb_build_object('score', b.score, 'categoryName', b.category_name, 'resetAt', s.started_at)
    from tournament_points_private.ranking_before_reset b
    cross join public.ranking_settings s
    where b.player_id = p_player_id
  );
end $$;

revoke all on function public.get_player_ranking_before_reset(uuid, uuid, uuid) from public, anon, authenticated;
grant execute on function public.get_player_ranking_before_reset(uuid, uuid, uuid) to service_role;
