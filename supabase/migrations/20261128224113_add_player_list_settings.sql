begin;

-- One tenant per database: a shared organizer directory configuration.
create table public.tenant_player_list_settings (
  surface text primary key check (surface = 'panel'),
  config jsonb not null check (jsonb_typeof(config) = 'object'),
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);
create index tenant_player_list_settings_updated_by_idx on public.tenant_player_list_settings(updated_by);
alter table public.tenant_player_list_settings enable row level security;
revoke all on public.tenant_player_list_settings from public, anon, authenticated;
grant select, insert, update on public.tenant_player_list_settings to authenticated;
grant all on public.tenant_player_list_settings to service_role;

create policy player_list_settings_read on public.tenant_player_list_settings
for select to authenticated using (
  exists (select 1 from public.organization_members m
    where m.user_id = (select auth.uid()) and m.is_active)
);
create policy player_list_settings_insert on public.tenant_player_list_settings
for insert to authenticated with check (
  updated_by = (select auth.uid()) and exists (select 1 from public.organization_members m
    where m.user_id = (select auth.uid()) and m.is_active and m.member_role in ('owner', 'admin'))
);
create policy player_list_settings_update on public.tenant_player_list_settings
for update to authenticated using (
  exists (select 1 from public.organization_members m
    where m.user_id = (select auth.uid()) and m.is_active and m.member_role in ('owner', 'admin'))
) with check (
  updated_by = (select auth.uid()) and exists (select 1 from public.organization_members m
    where m.user_id = (select auth.uid()) and m.is_active and m.member_role in ('owner', 'admin'))
);
comment on table public.tenant_player_list_settings is 'Shared organizer player order and default filters. Validated in TypeScript.';
notify pgrst, 'reload schema';
commit;
