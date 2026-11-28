'use client'

import { useEffect, useState } from 'react'
import { History, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { getPlayerRankingBeforeResetAction } from '@/lib/services/players/player-ranking-history.actions'
import type { PlayerRankingBeforeReset, PlayerRankingHistoryResult } from '@/lib/services/players/player-ranking-history.types'

interface Props {
  playerId: string
  tournamentId?: string
}

export const PlayerRankingBeforeResetSummary = ({ ranking }: { ranking: PlayerRankingBeforeReset | null }) => {
  if (!ranking) return <p className="text-sm text-muted-foreground">No hay un puntaje anterior registrado para este jugador.</p>

  const resetDate = new Date(ranking.resetAt).toLocaleDateString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires' })
  return <div className="space-y-2">
    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
      <p className="text-xl font-semibold tabular-nums text-foreground">
        {ranking.score === null ? <span className="text-sm font-medium">Sin puntaje registrado</span> : <>{ranking.score.toLocaleString('es-AR')} <span className="text-sm font-normal text-muted-foreground">pts</span></>}
      </p>
      <p className="text-sm text-muted-foreground">Categoría al reinicio: <span className="font-medium text-foreground">{ranking.categoryName ?? 'Sin categoría'}</span></p>
    </div>
    <p className="text-xs leading-relaxed text-muted-foreground">Guardado el {resetDate}. Es un dato histórico y no se suma al ranking actual.</p>
  </div>
}

export const PlayerRankingBeforeResetCard = ({ playerId, tournamentId }: Props) => {
  const [loaded, setLoaded] = useState<{ playerId: string; tournamentId?: string; result: PlayerRankingHistoryResult } | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    setLoaded(null)
    const handleLoad = async (): Promise<void> => {
      try {
        const result = await getPlayerRankingBeforeResetAction(playerId, tournamentId)
        if (active) setLoaded({ playerId, tournamentId, result })
      } catch {
        if (active) setLoaded({ playerId, tournamentId, result: { success: false, error: 'No se pudo cargar el puntaje anterior.' } })
      }
    }
    void handleLoad()
    return () => { active = false }
  }, [playerId, tournamentId, attempt])

  const result = loaded?.playerId === playerId && loaded.tournamentId === tournamentId ? loaded.result : null
  const handleRetry = (): void => setAttempt(value => value + 1)

  return <section aria-label="Puntaje anterior al reinicio" className="space-y-3 rounded-lg border border-border bg-muted/30 p-4">
    <h3 className="flex items-center gap-2 text-sm font-medium"><History aria-hidden="true" className="h-4 w-4 text-muted-foreground" />Puntaje anterior al reinicio</h3>
    {!result ? <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />Consultando puntaje anterior…</p>
      : result.success ? <PlayerRankingBeforeResetSummary ranking={result.ranking} />
      : <div className="space-y-2"><p role="alert" className="text-sm text-destructive">{result.error}</p><Button type="button" variant="outline" size="sm" onClick={handleRetry}>Volver a intentar</Button></div>}
  </section>
}
