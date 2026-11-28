'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/utils/supabase/server'
import { playerListConfigSchema } from '@/lib/players/player-list-settings'

export const savePlayerListSettings = async (input: unknown): Promise<{ success: true } | { success: false; error: string }> => {
  const parsed = playerListConfigSchema.safeParse(input)
  if (!parsed.success) return { success: false, error: parsed.error.issues[0]?.message ?? 'Revisá la configuración.' }
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) return { success: false, error: 'Iniciá sesión para guardar la configuración.' }
    const { data: membership, error: membershipError } = await supabase.from('organization_members')
      .select('member_role').eq('user_id', user.id).eq('is_active', true).maybeSingle()
    if (membershipError) throw membershipError
    if (!membership || !['owner', 'admin'].includes(membership.member_role)) {
      return { success: false, error: 'Solo los administradores pueden guardar la configuración.' }
    }
    if (parsed.data.category !== 'all') {
      const { data, error } = await supabase.from('categories').select('name').eq('name', parsed.data.category).maybeSingle()
      if (error) throw error
      if (!data) return { success: false, error: 'La categoría seleccionada no está disponible.' }
    }
    const { error } = await supabase.from('tenant_player_list_settings').upsert({
      surface: 'panel', config: parsed.data, updated_by: user.id, updated_at: new Date().toISOString(),
    }, { onConflict: 'surface' })
    if (error) throw error
    revalidatePath('/panel')
    revalidatePath('/panel-cpa')
    return { success: true }
  } catch (error) {
    console.error('[PlayerListSettings] Could not save:', error)
    return { success: false, error: 'No pudimos guardar la configuración. Intentá nuevamente.' }
  }
}
