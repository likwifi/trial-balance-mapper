import type { Cents } from './money'
import { allLines, type Template } from './templates'
import type { Account } from './trialBalance'

/** Account id to line id. */
export type Mapping = Record<string, string>

export interface LineResult {
  /** As shown in the statement. In profit and loss, expenses are negative. */
  amount: Cents
  accounts: Account[]
}

export interface Statements {
  lines: Record<string, LineResult>
  /** Balance sheet groups by id. The profit is included in its group. */
  groups: Record<string, Cents>
  /** Totals of the profit and loss statement by id. */
  totals: Record<string, Cents>
  totalAssets: Cents
  totalFunding: Cents
  profit: Cents
  unassigned: Account[]
  /** `total` is assets minus funding, and equals `trialBalance` minus `unassigned`. */
  difference: { total: Cents; trialBalance: Cents; unassigned: Cents }
  /** Ids of lines whose balance is on the opposite side of what is normal. */
  unusual: string[]
}

export function buildStatements(
  template: Template,
  accounts: Account[],
  mapping: Mapping,
): Statements {
  const members = new Map<string, Account[]>(allLines(template).map((line) => [line.id, []]))
  const unassigned: Account[] = []
  for (const account of accounts) {
    const line = mapping[account.id]
    const target = line === undefined ? undefined : members.get(line)
    if (target) target.push(account)
    else unassigned.push(account)
  }

  // Assets keep their sign. Everything else is turned around, so that credits
  // (equity, liabilities and income) are positive.
  const assetLines = new Set(template.assets.flatMap((group) => group.lines.map(({ id }) => id)))
  const lines: Record<string, LineResult> = {}
  const unusual: string[] = []
  for (const { id, side } of allLines(template)) {
    const own = members.get(id) ?? []
    const balance = sum(own.map((account) => account.balance))
    lines[id] = { amount: assetLines.has(id) ? balance : negate(balance), accounts: own }
    if ((side === 'debit' && balance < 0) || (side === 'credit' && balance > 0)) unusual.push(id)
  }
  const amountOf = (id: string) => lines[id]?.amount ?? 0

  let profit = 0
  const totals: Record<string, Cents> = {}
  for (const item of template.income) {
    if (item.kind === 'line') profit += amountOf(item.line.id)
    else totals[item.id] = profit
  }

  const groups: Record<string, Cents> = {}
  for (const group of [...template.assets, ...template.funding]) {
    groups[group.id] =
      sum(group.lines.map((line) => amountOf(line.id))) +
      (group.id === template.profitGroup ? profit : 0)
  }
  const totalAssets = sum(template.assets.map((group) => groups[group.id] ?? 0))
  const totalFunding = sum(template.funding.map((group) => groups[group.id] ?? 0))

  return {
    lines,
    groups,
    totals,
    totalAssets,
    totalFunding,
    profit,
    unassigned,
    difference: {
      total: totalAssets - totalFunding,
      trialBalance: sum(accounts.map((account) => account.balance)),
      unassigned: sum(unassigned.map((account) => account.balance)),
    },
    unusual,
  }
}

function sum(amounts: Cents[]): Cents {
  return amounts.reduce((total, amount) => total + amount, 0)
}

function negate(amount: Cents): Cents {
  return amount === 0 ? 0 : -amount
}
