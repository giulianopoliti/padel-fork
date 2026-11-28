import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { PlayerRankingBeforeResetSummary } from '../player-ranking-before-reset'

jest.mock('@/lib/services/players/player-ranking-history.actions', () => ({ getPlayerRankingBeforeResetAction: jest.fn() }))

const ranking = { score: 890, categoryName: '7ma', resetAt: '2026-11-28T22:34:14.484235Z' }

it('identifies the historical date and category and explains that points do not count toward the new ranking', () => {
  const html = renderToStaticMarkup(<PlayerRankingBeforeResetSummary ranking={ranking} />)
  expect(html).toContain('890')
  expect(html).toContain('7ma')
  expect(html).toContain('28/11/2026')
  expect(html).toContain('no se suma al ranking actual')
})

it('shows an actual zero score as recorded points', () => {
  const html = renderToStaticMarkup(<PlayerRankingBeforeResetSummary ranking={{ ...ranking, score: 0 }} />)
  expect(html).toContain('>0 ')
  expect(html).not.toContain('Sin puntaje registrado')
})

it('preserves the difference between a null score and a player without any backup', () => {
  const nullScore = renderToStaticMarkup(<PlayerRankingBeforeResetSummary ranking={{ ...ranking, score: null }} />)
  const missing = renderToStaticMarkup(<PlayerRankingBeforeResetSummary ranking={null} />)
  expect(nullScore).toContain('Sin puntaje registrado')
  expect(nullScore).toContain('28/11/2026')
  expect(missing).toContain('No hay un puntaje anterior registrado')
  expect(missing).not.toContain('pts')
})
