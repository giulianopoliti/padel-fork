jest.mock('@/lib/supabase-admin', () => ({ supabaseAdmin: { from: jest.fn() } }))
import { DEFAULT_PLAYER_LIST_CONFIG, playerListConfigSchema } from '@/lib/players/player-list-settings'
import { applyRobustPlayerSearch, searchPlayersGlobally, type PlayerSearchRecord } from '@/lib/services/player-search-service'
import { supabaseAdmin } from '@/lib/supabase-admin'

const player = (id: string, first_name: string, extra: Partial<PlayerSearchRecord> = {}): PlayerSearchRecord => ({
  id, first_name, last_name: 'Pérez', dni: null, phone: null, score: 0, category_name: null, ...extra,
})

it('applies priorities and direction before pagination, with stable ties and missing values last', () => {
  const players = [
    player('z', 'Zoé', { score: 100 }),
    player('b', 'Álvaro', { score: 100 }),
    player('a', 'Álvaro', { score: 100 }),
    player('linked', 'Ana', { user_id: 'account', score: 5 }),
    player('missing', 'A', { score: null }),
  ]
  const sortRules = DEFAULT_PLAYER_LIST_CONFIG.rules
  expect(applyRobustPlayerSearch({ players, sortRules, page: 2, pageSize: 2 }).players.map(p => p.id)).toEqual(['z', 'linked'])
  expect(applyRobustPlayerSearch({ players, sortRules: [{ field: 'account', direction: 'desc' }, ...sortRules] }).players[0].id).toBe('linked')
  expect(applyRobustPlayerSearch({ players, sortRules: [{ field: 'ranking', direction: 'asc' }] }).players.at(-1)?.id).toBe('missing')
})

it('orders categories numerically and preserves precise search matches before configured order', () => {
  const players = [player('a', 'Ana', { category_name: '9na', score: 1 }), player('b', 'Anabel', { category_name: '1ra', score: 100 })]
  expect(applyRobustPlayerSearch({ players, sortRules: [{ field: 'category', direction: 'asc' }] }).players.map(p => p.id)).toEqual(['b', 'a'])
  expect(applyRobustPlayerSearch({ players, searchTerm: 'Ana', sortRules: DEFAULT_PLAYER_LIST_CONFIG.rules }).players[0].id).toBe('a')
})

it('combines account, gender and category filters before computing totals and pages', async () => {
  const query = {
    select: jest.fn().mockReturnThis(), order: jest.fn().mockReturnThis(),
    range: jest.fn().mockResolvedValue({ data: [
      player('match', 'Ana', { category_name: '7ma', gender: 'FEMALE', user_id: 'user' }),
      player('unlinked', 'Eva', { category_name: '7ma', gender: 'FEMALE', users: { email: 'email@example.com' } }),
      player('male', 'Juan', { category_name: '7ma', gender: 'MALE', user_id: 'user2' }),
      player('category', 'María', { category_name: '6ta', gender: 'FEMALE', user_id: 'user3' }),
    ], error: null }),
  }
  jest.mocked(supabaseAdmin.from).mockReturnValue(query as never)
  const result = await searchPlayersGlobally({ categoryFilter: '7ma', genderFilter: 'FEMALE', accountFilter: 'linked', sortRules: DEFAULT_PLAYER_LIST_CONFIG.rules })
  expect(result.players.map(p => p.id)).toEqual(['match'])
  expect(result.total).toBe(1)
})

it('rejects duplicate criteria, empty rules, invalid filters and unexpected fields', () => {
  expect(playerListConfigSchema.safeParse(DEFAULT_PLAYER_LIST_CONFIG).success).toBe(true)
  for (const config of [
    { ...DEFAULT_PLAYER_LIST_CONFIG, rules: [] },
    { ...DEFAULT_PLAYER_LIST_CONFIG, rules: [DEFAULT_PLAYER_LIST_CONFIG.rules[0], DEFAULT_PLAYER_LIST_CONFIG.rules[0]] },
    { ...DEFAULT_PLAYER_LIST_CONFIG, account: 'anything' },
    { ...DEFAULT_PLAYER_LIST_CONFIG, organization_id: 'injected' },
  ]) expect(playerListConfigSchema.safeParse(config).success).toBe(false)
})
