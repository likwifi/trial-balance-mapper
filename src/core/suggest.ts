import type { Mapping } from './statements'
import type { Chart, Template } from './templates'
import type { Account } from './trialBalance'

/** Proposes a line for each account that gives a hint. Nothing is assigned here. */
export function suggestLines(
  template: Template,
  chartId: string | null,
  accounts: Account[],
): Mapping {
  const chart = template.charts.find(({ id }) => id === chartId)
  const suggestions: Mapping = {}
  for (const account of accounts) {
    const line = (chart && byNumber(chart, account)) ?? byName(template, account)
    if (line) suggestions[account.id] = line
  }
  return suggestions
}

/**
 * Finds the chart of accounts in use: the one whose numbers agree most often
 * with what the accounts are called. Null if none or several fit best.
 */
export function detectChart(template: Template, accounts: Account[]): string | null {
  const scores = template.charts.map((chart) => ({
    id: chart.id,
    score: accounts.filter((account) => {
      const line = byName(template, account)
      return line !== undefined && line === byNumber(chart, account)
    }).length,
  }))
  const best = Math.max(0, ...scores.map(({ score }) => score))
  const winners = scores.filter(({ score }) => score === best)
  return best > 0 && winners.length === 1 ? (winners[0]?.id ?? null) : null
}

function byNumber(chart: Chart, { id }: Account): string | undefined {
  if (!/^\d+$/.test(id)) return undefined
  const number = Number(id)
  return chart.ranges.find(([from, to]) => number >= from && number <= to)?.[2]
}

function byName(template: Template, { name }: Account): string | undefined {
  return template.words.find(([pattern]) => pattern.test(name))?.[1]
}
