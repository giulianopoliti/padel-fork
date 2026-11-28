export interface PlayerRankingBeforeReset {
  score: number | null
  categoryName: string | null
  resetAt: string
}

export type PlayerRankingHistoryResult =
  | { success: true; ranking: PlayerRankingBeforeReset | null }
  | { success: false; error: string }
