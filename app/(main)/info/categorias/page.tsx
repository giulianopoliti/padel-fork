import type { Metadata } from 'next'
import { getTenantBranding } from '@/config/tenant'
import { createClient } from '@/utils/supabase/server'
import { getRankingSettings } from '@/lib/services/points/services/ranking-settings'
import { RankingRules } from '@/components/ranking/ranking-rules'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Ranking y categorías', description: 'Cómo se suman los puntos, cómo se asciende y qué pasa con el puntaje al cambiar de categoría.' }

const CategoriesInfoPage = async () => {
  const supabase = await createClient()
  const settings = await getRankingSettings(supabase)
  return <RankingRules isFv={getTenantBranding().key === 'padel-fv'} startedAt={settings?.started_at ?? null} />
}

export default CategoriesInfoPage
