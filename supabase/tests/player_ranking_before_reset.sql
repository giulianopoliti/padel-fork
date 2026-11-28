-- Local/disposable database only. All fixtures are rolled back.
begin;
create function pg_temp.rid(label text) returns uuid language sql immutable as $$
  select md5('previous-ranking-test-' || label)::uuid
$$;
create function pg_temp.assert_ranking(condition boolean, label text) returns void language plpgsql as $$
begin
  if condition is not true then raise exception 'FAIL: %', label; end if;
end $$;
create function pg_temp.history(player_label text, actor_label text, tournament_label text default null)
returns jsonb language sql as $$
  select public.get_player_ranking_before_reset(pg_temp.rid(player_label), pg_temp.rid(actor_label),
    case when tournament_label is not null then pg_temp.rid(tournament_label) end)
$$;

insert into auth.users(id,email)
select pg_temp.rid(k), k || '-ranking@example.invalid'
from unnest(array['owner','other_owner','admin','organizer','inactive','player']) k;
insert into public.users(id,email,role)
select pg_temp.rid(k), k || '-ranking@example.invalid',
  case when k='admin' then 'ADMIN'::public."ROLE"
    when k in ('organizer','inactive') then 'ORGANIZADOR'::public."ROLE"
    when k='player' then 'PLAYER'::public."ROLE" else 'CLUB'::public."ROLE" end
from unnest(array['owner','other_owner','admin','organizer','inactive','player']) k;
insert into public.organizaciones(id,name,slug) values(pg_temp.rid('org'),'Ranking history fixture','ranking-history-fixture');
insert into public.organization_members(organizacion_id,user_id,is_active) values
  (pg_temp.rid('org'),pg_temp.rid('organizer'),true),
  (pg_temp.rid('org'),pg_temp.rid('inactive'),false),
  (pg_temp.rid('org'),pg_temp.rid('player'),true);
insert into public.clubes(id,user_id,name) values
  (pg_temp.rid('club'),pg_temp.rid('owner'),'Ranking club'),
  (pg_temp.rid('other_club'),pg_temp.rid('other_owner'),'Other club');
insert into public.categories(name,level,initial_score) values ('8va',8,0),('7ma',7,0) on conflict(name) do nothing;
insert into public.players(id,first_name,last_name,category_name,score,club_id) values
  (pg_temp.rid('scored'),'Score','Fixture','8va',890,pg_temp.rid('club')),
  (pg_temp.rid('zero'),'Zero','Fixture','7ma',0,pg_temp.rid('other_club')),
  (pg_temp.rid('null'),'Null','Fixture',null,null,pg_temp.rid('club')),
  (pg_temp.rid('new'),'New','Fixture','8va',0,pg_temp.rid('club'));
insert into public.ranking_settings(policy,started_at) values('FV_LEAGUE','2026-11-28T22:34:14Z');
insert into tournament_points_private.ranking_before_reset(player_id,score,category_name)
select id,score,category_name from public.players where id in (pg_temp.rid('scored'),pg_temp.rid('zero'),pg_temp.rid('null'));
insert into public.tournaments(id,club_id,organization_id,name,type,status,category_name) values
  (pg_temp.rid('tournament'),pg_temp.rid('club'),pg_temp.rid('org'),'Ranking history tournament','LONG','NOT_STARTED','8va'),
  (pg_temp.rid('other_tournament'),pg_temp.rid('other_club'),null,'Other tournament','LONG','NOT_STARTED','8va');

select pg_temp.assert_ranking(not has_function_privilege('anon','public.get_player_ranking_before_reset(uuid,uuid,uuid)','EXECUTE'),'anonymous access revoked');
select pg_temp.assert_ranking(not has_function_privilege('authenticated','public.get_player_ranking_before_reset(uuid,uuid,uuid)','EXECUTE'),'authenticated clients cannot spoof actors');
select pg_temp.assert_ranking(has_function_privilege('service_role','public.get_player_ranking_before_reset(uuid,uuid,uuid)','EXECUTE'),'server can call the reader');

set local role service_role;
select pg_temp.assert_ranking(pg_temp.history('scored','organizer')->>'score'='890','active organizer sees the original score');
select pg_temp.assert_ranking(pg_temp.history('scored','owner')->>'score'='890','club sees its own player');
select pg_temp.assert_ranking(pg_temp.history('zero','admin')->>'score'='0','admin sees a recorded zero');
select pg_temp.assert_ranking(pg_temp.history('null','organizer')->'score'='null'::jsonb,'null score is preserved');
select pg_temp.assert_ranking(pg_temp.history('new','organizer') is null,'new player has no backup');
select pg_temp.assert_ranking(pg_temp.history('scored','owner','tournament')->>'categoryName'='8va','tournament owner can read');
select pg_temp.assert_ranking(pg_temp.history('scored','organizer','tournament')->>'score'='890','organization tournament permission is valid');

do $$
declare denied_actor text;
begin
  foreach denied_actor in array array['inactive','player','unknown','other_owner'] loop
    begin
      perform pg_temp.history('scored',denied_actor);
      raise exception 'FAIL: unauthorized actor % read a backup',denied_actor;
    exception when insufficient_privilege then null;
    end;
  end loop;
  begin
    perform pg_temp.history('scored','organizer','other_tournament');
    raise exception 'FAIL: organizer read through an unmanaged tournament';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

update public.players set category_name='7ma',score=12 where id=pg_temp.rid('scored');
update public.ranking_settings set policy='ELITE_AMERICAN';
set local role service_role;
select pg_temp.assert_ranking(pg_temp.history('scored','organizer')->>'categoryName'='8va','historical category remains unchanged after recategorization');
select pg_temp.assert_ranking(pg_temp.history('scored','organizer')->>'score'='890','Elite reads the same original score after new activity');
select pg_temp.assert_ranking((select score=12 and category_name='7ma' from public.players where id=pg_temp.rid('scored')),'reading does not restore the active score or category');
select pg_temp.assert_ranking((select count(*)=3 from tournament_points_private.ranking_before_reset),'reading does not change the backup');
reset role;
rollback;
