import Link from 'next/link'
import { FIXED_RANKING } from '@/lib/services/points/config/fixed-ranking'

interface RankingRulesProps {
  isFv: boolean
  startedAt: string | null
}

const roundNames: Record<string, string> = {
  '16VOS': 'Eliminado en 16vos', '8VOS': 'Eliminado en 8vos', '4TOS': 'Eliminado en cuartos',
  SEMIFINAL: 'Eliminado en semifinal', FINAL: 'Finalista',
}

export const RankingRules = ({ isFv, startedAt }: RankingRulesProps) => {
  const rules = FIXED_RANKING[isFv ? 'FV_LEAGUE' : 'ELITE_AMERICAN']
  const competition = isFv ? 'Liga' : 'Americano'
  const resetDate = startedAt ? new Date(startedAt).toLocaleDateString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires' }) : null

  return <main className="container mx-auto max-w-3xl space-y-8 px-4 py-8 sm:py-12">
    <Link href="/" className="inline-flex min-h-11 items-center text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">Volver al inicio</Link>
    <header className="space-y-3">
      <h1 className="text-3xl font-bold tracking-tight">Ranking y categorías</h1>
      <p className="leading-relaxed text-muted-foreground">Cómo se suman los puntos y cómo se asciende en {isFv ? 'las Ligas de Padel FV' : 'los Americanos de TPE Padel / Elite'}.</p>
    </header>

    {!resetDate ? <p className="leading-relaxed">El nuevo reglamento está pendiente de activación. La organización informará la fecha de inicio.</p> : <>
      <section className="space-y-3" aria-labelledby="ranking-points-heading">
        <h2 id="ranking-points-heading" className="text-xl font-semibold">Cómo se suman los puntos</h2>
        <p className="leading-relaxed">Cada victoria jugada en {competition} suma <strong>{rules.win} puntos</strong> por jugador. Las derrotas suman <strong>0 puntos</strong>.</p>
        <p className="leading-relaxed text-muted-foreground">Los puntos se acreditan cuando la organización finaliza el torneo y confirma su revisión. Cargar el resultado de un partido no los acredita por separado.</p>
        <p className="leading-relaxed">El puntaje ordena el ranking dentro de la categoría oficial. <strong>Acumular puntos no cambia automáticamente tu categoría.</strong></p>
      </section>

      <section className="space-y-3" aria-labelledby="ranking-bonuses-heading">
        <h2 id="ranking-bonuses-heading" className="text-xl font-semibold">Bonos por instancia</h2>
        <p className="leading-relaxed text-muted-foreground">A las victorias se suma un único bono por la instancia alcanzada. Los bonos de las distintas rondas no se acumulan entre sí.</p>
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Bonos por jugador en {isFv ? 'Ligas de FV' : 'Americanos de Elite'}</caption>
            <thead className="bg-muted/50"><tr><th scope="col" className="px-4 py-3 font-medium">Resultado</th><th scope="col" className="px-4 py-3 text-right font-medium">Puntos</th></tr></thead>
            <tbody>{Object.entries(rules.eliminated).map(([round, points]) => <tr key={round} className="border-t border-border">
              <td className="px-4 py-3">{roundNames[round]}</td><td className="px-4 py-3 text-right tabular-nums">+{points}</td>
            </tr>)}<tr className="border-t border-border"><td className="px-4 py-3">{isFv ? 'Campeón que sigue en su categoría' : 'Campeón'}</td><td className="px-4 py-3 text-right tabular-nums">+{rules.champion}</td></tr></tbody>
          </table>
        </div>
        <p className="text-sm leading-relaxed text-muted-foreground">El bono corresponde a la llave principal o Copa Oro. Las victorias jugadas en Copa Plata también suman. Un pase por BYE o W.O. sin jugar suma 0 por victoria.</p>
      </section>

      <section className="space-y-3" aria-labelledby="ranking-promotions-heading">
        <h2 id="ranking-promotions-heading" className="text-xl font-semibold">Cómo se asciende</h2>
        {isFv ? <>
          <p className="leading-relaxed">Los campeones de una Liga de categoría única pueden <strong>ascender automáticamente un nivel al acreditar el torneo</strong>. Este ascenso está previsto para las Ligas de 8va a 4ta, con destino hasta 3ra, siempre que las categorías estén habilitadas y el jugador compita en su categoría oficial.</p>
          <p className="leading-relaxed">La organización puede mantener a uno o a ambos integrantes de la pareja en su categoría antes de confirmar. También puede revertir un ascenso después, siempre que no haya otro cambio de categoría posterior.</p>
          <p className="leading-relaxed text-muted-foreground">Las finales con suplentes, W.O. o descalificación y las Ligas de categorías combinadas requieren revisión manual. Los demás cambios de categoría los decide la organización; no hay un puntaje mínimo que obligue a ascender.</p>
        </> : <>
          <p className="leading-relaxed"><strong>Los ascensos son manuales y los decide la organización.</strong> Ganar un Americano o alcanzar cierta cantidad de puntos no produce un ascenso automático.</p>
          <p className="leading-relaxed">Los títulos quedan registrados por jugador y categoría. La organización puede consultar ese historial para decidir las recategorizaciones. En los Americanos de zona única se confirma la pareja campeona en la tabla definitiva.</p>
        </>}
      </section>

      <section className="space-y-3" aria-labelledby="ranking-new-category-heading">
        <h2 id="ranking-new-category-heading" className="text-xl font-semibold">Qué pasa con los puntos si cambiás de categoría</h2>
        <p className="leading-relaxed"><strong>Empezás con 0 puntos en la nueva categoría.</strong> El saldo anterior no se traslada a la categoría de destino. Los resultados de los torneos acreditados conservan su historial.</p>
        {isFv ? <>
          <p className="leading-relaxed">Si salís campeón y permanecés en la misma categoría, conservás tu saldo y sumás tus victorias más <strong>300 puntos por el título</strong>. Si ascendés por ese campeonato, la nueva categoría empieza en cero y no se agrega ese bono de 300.</p>
          <p className="leading-relaxed text-muted-foreground">Si la organización revierte ese ascenso, se restaura la categoría y el saldo de origen correspondiente, incluido el bono del título.</p>
        </> : <p className="leading-relaxed text-muted-foreground">Por ejemplo, si la organización te asciende de 7ma a 6ta, empezás el ranking de 6ta con 0 puntos, sin importar cuántos tenías en 7ma.</p>}
      </section>

      <section className="space-y-3 border-t border-border pt-6" aria-labelledby="ranking-start-heading">
        <h2 id="ranking-start-heading" className="text-xl font-semibold">Inicio del ranking actual</h2>
        <p className="leading-relaxed text-muted-foreground">El {resetDate} todos los puntajes comenzaron en 0, conservando la categoría de cada jugador. Los puntajes anteriores quedaron respaldados y no se suman al ranking actual. Los jugadores nuevos también empiezan con 0 en su categoría asignada.</p>
      </section>
      <Link href="/ranking" className="inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4">Ver ranking</Link>
    </>}
  </main>
}
