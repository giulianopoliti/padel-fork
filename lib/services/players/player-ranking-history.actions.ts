'use server'

import { z } from 'zod'
import { createClient, createClientServiceRole } from '@/utils/supabase/server'
import type { PlayerRankingHistoryResult } from './player-ranking-history.types'

const requestSchema = z.object({ playerId: z.string().uuid(), tournamentId: z.string().uuid().optional() })
const rankingSchema = z.object({
  score: z.number().finite().nullable(),
  categoryName: z.string().nullable(),
  resetAt: z.string().datetime({ offset: true }),
}).nullable()

export const getPlayerRankingBeforeResetAction = async (
  playerId: string, tournamentId?: string,
): Promise<PlayerRankingHistoryResult> => {
  const request = requestSchema.safeParse({ playerId, tournamentId })
  if (!request.success) return { success: false, error: 'No se pudo identificar al jugador.' }

  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) return { success: false, error: 'Iniciá sesión para consultar el puntaje anterior.' }

    // Actor from the session only; the RPC checks management permissions again.
    const service = await createClientServiceRole()
    const { data, error } = await service.rpc('get_player_ranking_before_reset', {
      p_player_id: request.data.playerId,
      p_actor_id: user.id,
      p_tournament_id: request.data.tournamentId ?? null,
    })
    if (error) {
      if (error.code === '42501') return { success: false, error: 'No tenés permiso para consultar este puntaje.' }
      console.error('[Player ranking history]', error.code)
      return { success: false, error: 'No se pudo cargar el puntaje anterior. Probá nuevamente más tarde.' }
    }
    const ranking = rankingSchema.safeParse(data)
    if (!ranking.success) return { success: false, error: 'No se pudo leer el puntaje anterior.' }
    return { success: true, ranking: ranking.data }
  } catch {
    return { success: false, error: 'No se pudo cargar el puntaje anterior. Probá nuevamente más tarde.' }
  }
}
