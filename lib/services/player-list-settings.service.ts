import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'
import { DEFAULT_PLAYER_LIST_CONFIG, playerListConfigSchema, type PlayerListSettings } from '@/lib/players/player-list-settings'

export const getPlayerListSettings = async (supabase: SupabaseClient): Promise<PlayerListSettings> => {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) throw new Error('Iniciá sesión para consultar la configuración de jugadores.')
  const [settings, membership] = await Promise.all([
    supabase.from('tenant_player_list_settings').select('config').eq('surface', 'panel').maybeSingle(),
    supabase.from('organization_members').select('member_role').eq('user_id', user.id).eq('is_active', true).maybeSingle(),
  ])
  if (membership.error) throw membership.error
  const canEdit = ['owner', 'admin'].includes(membership.data?.member_role ?? '')
  if (settings.error) {
    if (['42P01', 'PGRST205'].includes(settings.error.code)) {
      return { config: DEFAULT_PLAYER_LIST_CONFIG, configured: false, canEdit, available: false }
    }
    throw settings.error
  }
  if (!settings.data) return { config: DEFAULT_PLAYER_LIST_CONFIG, configured: false, canEdit, available: true }
  const parsed = playerListConfigSchema.safeParse(settings.data.config)
  if (!parsed.success) throw new Error('La configuración guardada de jugadores no es válida.')
  return { config: parsed.data, configured: true, canEdit, available: true }
}
