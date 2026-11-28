import Link from 'next/link'

export const RankingRulesLink = ({ dark = false }: { dark?: boolean }) => (
  <Link
    href="/info/categorias"
    prefetch={false}
    className={`inline-flex min-h-11 items-center rounded-sm py-2 text-xs font-medium underline-offset-4 transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${dark ? 'text-slate-400 hover:text-white focus-visible:ring-offset-[#152340]' : 'text-muted-foreground hover:text-foreground'}`}
  >
    Ranking y categorías
  </Link>
)
