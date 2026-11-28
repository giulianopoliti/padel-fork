jest.mock('server-only', () => ({}))
import { getPlayerListSettings } from '@/lib/services/player-list-settings.service'
import { DEFAULT_PLAYER_LIST_CONFIG } from '@/lib/players/player-list-settings'
import type { SupabaseClient } from '@supabase/supabase-js'

const client = (role: string | null, config: unknown, error: { code: string } | null = null, authenticated = true): SupabaseClient => ({
  auth: { getUser: async () => ({ data: { user: authenticated ? { id: 'viewer' } : null }, error: null }) },
  from: (table: string) => {
    const query = {
      select: () => query, eq: () => query,
      maybeSingle: async () => table === 'organization_members'
        ? { data: role ? { member_role: role } : null, error: null }
        : { data: config ? { config } : null, error },
    }
    return query
  },
} as unknown as SupabaseClient)

it('loads persisted filters and priorities for members without granting write permissions', async () => {
  const config = { ...DEFAULT_PLAYER_LIST_CONFIG, account: 'linked' }
  expect(await getPlayerListSettings(client('member', config))).toEqual({ config, configured: true, canEdit: false, available: true })
})
it('uses defaults before the first save and allows admins to configure the view', async () => {
  expect(await getPlayerListSettings(client('admin', null))).toEqual({ config: DEFAULT_PLAYER_LIST_CONFIG, configured: false, canEdit: true, available: true })
})
it('keeps temporary views available before migration deployment without claiming persistence works', async () => {
  expect(await getPlayerListSettings(client('admin', null, { code: 'PGRST205' }))).toMatchObject({ configured: false, available: false })
})
it('surfaces real database errors and invalid saved configuration', async () => {
  await expect(getPlayerListSettings(client('admin', null, { code: '42501' }))).rejects.toEqual({ code: '42501' })
  await expect(getPlayerListSettings(client('admin', { rules: [] }))).rejects.toThrow('no es válida')
})
it('requires an authenticated session', async () => {
  await expect(getPlayerListSettings(client(null, null, null, false))).rejects.toThrow('Iniciá sesión')
})
