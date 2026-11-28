import { createClient, createClientServiceRole } from '@/utils/supabase/server'
import { getPlayerRankingBeforeResetAction } from '../player-ranking-history.actions'

jest.mock('@/utils/supabase/server', () => ({ createClient: jest.fn(), createClientServiceRole: jest.fn() }))

const playerId = 'ab100000-0000-4000-8000-000000000001'
const tournamentId = 'ab400000-0000-4000-8000-000000000001'
const actorId = 'ab000000-0000-4000-8000-000000000001'
const ranking = { score: 890, categoryName: '7ma', resetAt: '2026-11-28T22:34:14.484235+00:00' }
const rpc = jest.fn()

beforeEach(() => {
  jest.clearAllMocks()
  ;(createClient as jest.Mock).mockResolvedValue({ auth: { getUser: jest.fn().mockResolvedValue({ data: { user: { id: actorId } }, error: null }) } })
  ;(createClientServiceRole as jest.Mock).mockResolvedValue({ rpc })
  rpc.mockResolvedValue({ data: ranking, error: null })
})

it('uses the authenticated actor and forwards the tournament for permission checks', async () => {
  expect(await getPlayerRankingBeforeResetAction(playerId, tournamentId)).toEqual({ success: true, ranking })
  expect(rpc).toHaveBeenCalledWith('get_player_ranking_before_reset', {
    p_player_id: playerId, p_actor_id: actorId, p_tournament_id: tournamentId,
  })
})

it('supports organizer panel lookup without a tournament', async () => {
  await getPlayerRankingBeforeResetAction(playerId)
  expect(rpc).toHaveBeenCalledWith('get_player_ranking_before_reset', {
    p_player_id: playerId, p_actor_id: actorId, p_tournament_id: null,
  })
})

it.each([0, -54, null])('preserves the original score %s without treating it as a missing backup', async score => {
  rpc.mockResolvedValue({ data: { ...ranking, score }, error: null })
  expect(await getPlayerRankingBeforeResetAction(playerId)).toEqual({ success: true, ranking: { ...ranking, score } })
})

it('distinguishes players without a backup', async () => {
  rpc.mockResolvedValue({ data: null, error: null })
  expect(await getPlayerRankingBeforeResetAction(playerId)).toEqual({ success: true, ranking: null })
})

it('never creates a privileged client without a valid session', async () => {
  ;(createClient as jest.Mock).mockResolvedValue({ auth: { getUser: jest.fn().mockResolvedValue({ data: { user: null }, error: null }) } })
  expect((await getPlayerRankingBeforeResetAction(playerId)).success).toBe(false)
  expect(createClientServiceRole).not.toHaveBeenCalled()
})

it('rejects invalid identifiers before accessing the database', async () => {
  expect((await getPlayerRankingBeforeResetAction('invalid')).success).toBe(false)
  expect((await getPlayerRankingBeforeResetAction(playerId, 'invalid')).success).toBe(false)
  expect(createClient).not.toHaveBeenCalled()
})

it('returns no historical data when management permission is denied', async () => {
  rpc.mockResolvedValue({ data: null, error: { code: '42501' } })
  expect(await getPlayerRankingBeforeResetAction(playerId)).toEqual({ success: false, error: 'No tenés permiso para consultar este puntaje.' })
})

it('does not expose database messages when the migration is not deployed', async () => {
  const log = jest.spyOn(console, 'error').mockImplementation(() => undefined)
  rpc.mockResolvedValue({ data: null, error: { code: 'PGRST202', message: 'Internal schema details' } })
  const result = await getPlayerRankingBeforeResetAction(playerId)
  expect(result.success).toBe(false)
  expect(JSON.stringify(result)).not.toContain('Internal schema')
  log.mockRestore()
})
