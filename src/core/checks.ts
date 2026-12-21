import { formatBalance } from './formatBalance'
import { formatCents } from './money'
import type { Statements } from './statements'
import type { SkippedRow } from './trialBalance'

export interface Checks {
  done: boolean
  headline: string
  /** Everything that keeps the statements from being finished. */
  reasons: string[]
}

export function describeChecks(statements: Statements, skipped: SkippedRow[]): Checks {
  const { difference, unassigned } = statements
  const reasons: string[] = []
  if (unassigned.length > 0) {
    const count = unassigned.length === 1 ? '1 account has' : `${unassigned.length} accounts have`
    reasons.push(`${count} no line yet (${formatBalance(difference.unassigned)}).`)
  }
  if (difference.trialBalance !== 0) {
    const amount = formatBalance(difference.trialBalance)
    reasons.push(
      `The trial balance itself is out by ${amount}. Assigning accounts cannot fix that.`,
    )
  }
  for (const { row, reason } of skipped.filter((entry) => entry.problem)) {
    reasons.push(`Row ${row} of the file was left out: ${reason}.`)
  }

  let headline = 'The balance sheet balances and every account has a line.'
  if (difference.total !== 0) {
    const amount = formatCents(Math.abs(difference.total))
    headline = `Assets and equity and liabilities differ by ${amount}.`
  } else if (reasons.length > 0) {
    headline = 'The balance sheet balances, but it is not complete.'
  }
  return { done: reasons.length === 0, headline, reasons }
}
