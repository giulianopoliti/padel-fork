import { z } from 'zod'

export const PLAYER_SORT_FIELDS = {
  ranking: 'Ranking (puntos)', name: 'Nombre', last_name: 'Apellido',
  category: 'Categoría', account: 'Cuenta vinculada',
} as const
export type PlayerSortField = keyof typeof PLAYER_SORT_FIELDS
export const playerSortRulesSchema = z.array(z.object({
  field: z.enum(['ranking', 'name', 'last_name', 'category', 'account']),
  direction: z.enum(['asc', 'desc']),
}).strict()).min(1).max(5).refine(
  rules => new Set(rules.map(rule => rule.field)).size === rules.length,
  'Cada criterio debe aparecer una sola vez.',
)
export const playerListConfigSchema = z.object({
  rules: playerSortRulesSchema,
  category: z.string().trim().min(1).max(80),
  gender: z.enum(['all', 'MALE', 'FEMALE']),
  account: z.enum(['all', 'linked', 'unlinked']),
}).strict()
export type PlayerListConfig = z.infer<typeof playerListConfigSchema>
export type PlayerSortRule = PlayerListConfig['rules'][number]
export interface PlayerListSettings { config: PlayerListConfig; configured: boolean; canEdit: boolean; available: boolean }
export const DEFAULT_PLAYER_LIST_CONFIG: PlayerListConfig = {
  rules: [{ field: 'ranking', direction: 'desc' }, { field: 'name', direction: 'asc' }],
  category: 'all', gender: 'all', account: 'all',
}

interface SortablePlayer {
  id: string; first_name: string | null; last_name: string | null
  score: number | null; category_name: string | null; user_id?: string | null
}
const collator = new Intl.Collator('es', { sensitivity: 'base', numeric: true })
const getValue = (player: SortablePlayer, field: PlayerSortField): string | number | null => {
  if (field === 'ranking') return player.score
  if (field === 'name') return player.first_name?.trim() || null
  if (field === 'last_name') return player.last_name?.trim() || null
  if (field === 'account') return player.user_id ? 1 : 0
  const category = player.category_name?.match(/^([1-9])(?:ra|da|ta|ma|va|na)$/)
  return category ? Number(category[1]) : null
}
export const comparePlayers = (left: SortablePlayer, right: SortablePlayer, rules: PlayerSortRule[]): number => {
  for (const { field, direction } of rules) {
    const a = getValue(left, field)
    const b = getValue(right, field)
    // Missing values always appear last, in either direction.
    if (a === null && b !== null) return 1
    if (b === null && a !== null) return -1
    if (a === null || b === null) continue
    const comparison = typeof a === 'number' && typeof b === 'number' ? a - b : collator.compare(String(a), String(b))
    if (comparison) return direction === 'asc' ? comparison : -comparison
  }
  return collator.compare(`${left.first_name ?? ''} ${left.last_name ?? ''}`, `${right.first_name ?? ''} ${right.last_name ?? ''}`)
    || left.id.localeCompare(right.id)
}
