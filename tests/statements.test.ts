import { describe, expect, test } from 'vitest'
import { buildStatements, type Mapping } from '../src/core/statements'
import { allLines, templates } from '../src/core/templates'
import { hgb } from '../src/core/templates/hgb'
import type { Account } from '../src/core/trialBalance'

const account = (id: string, balance: number): Account => ({
  id,
  number: id,
  name: `Account ${id}`,
  balance,
  rows: [1],
})

const accounts = [
  account('1800', 70000),
  account('1200', 50000),
  account('2900', -40000),
  account('4400', -100000),
  account('6000', 15000),
  account('7600', 5000),
]
const mapping: Mapping = {
  '1800': 'cash',
  '1200': 'receivables',
  '2900': 'capital',
  '4400': 'revenue',
  '6000': 'staff',
  '7600': 'incomeTax',
}

describe('statements', () => {
  const result = buildStatements(hgb, accounts, mapping)

  test('show assets, equity and liabilities as positive amounts', () => {
    expect(result.lines.cash?.amount).toBe(70000)
    expect(result.lines.capital?.amount).toBe(40000)
    expect(result.groups.current).toBe(120000)
  })

  test('show income as positive and expenses as negative amounts', () => {
    expect(result.lines.revenue?.amount).toBe(100000)
    expect(result.lines.staff?.amount).toBe(-15000)
  })

  test('carry the profit into equity', () => {
    expect(result.profit).toBe(80000)
    expect(result.totals.profit).toBe(80000)
    expect(result.groups.equity).toBe(120000)
  })

  test('balance', () => {
    expect(result.totalAssets).toBe(120000)
    expect(result.totalFunding).toBe(120000)
    expect(result.difference).toEqual({ total: 0, trialBalance: 0, unassigned: 0 })
  })

  test('list the accounts behind each line', () => {
    expect(result.lines.cash?.accounts.map((entry) => entry.id)).toEqual(['1800'])
  })
})

describe('a difference is explained', () => {
  test('by accounts without a line', () => {
    const { '1200': _, ...incomplete } = mapping
    const result = buildStatements(hgb, accounts, incomplete)
    expect(result.unassigned.map((entry) => entry.id)).toEqual(['1200'])
    expect(result.difference).toEqual({ total: -50000, trialBalance: 0, unassigned: 50000 })
  })

  test('by a trial balance that does not add up', () => {
    const result = buildStatements(hgb, [...accounts, account('1', 300)], {
      ...mapping,
      '1': 'cash',
    })
    expect(result.difference).toEqual({ total: 300, trialBalance: 300, unassigned: 0 })
  })
})

test('an account assigned to an unknown line counts as unassigned', () => {
  const result = buildStatements(hgb, [account('1', 5)], { '1': 'nonsense' })
  expect(result.unassigned).toHaveLength(1)
})

test('lines with a balance on the unusual side are pointed out', () => {
  const overdrawn = [account('1', -500), account('2', 800), account('3', -300), account('4', 100)]
  const result = buildStatements(hgb, overdrawn, { '1': 'cash', '2': 'tangible', '3': 'tangible' })
  expect(result.unusual).toEqual(['cash'])
})

test('a loss brought forward is not unusual', () => {
  const result = buildStatements(hgb, [account('1', 900)], { '1': 'broughtForward' })
  expect(result.unusual).toEqual([])
})

describe.each(templates)('for any assignment in $name', (template) => {
  test('the difference equals trial balance difference minus unassigned accounts', () => {
    const lines = allLines(template)
    let seed = 7
    const random = (limit: number) => {
      seed = (seed * 48271) % 2147483647
      return seed % limit
    }
    for (let round = 0; round < 200; round++) {
      const some = Array.from({ length: 30 }, (_, i) =>
        account(String(i), random(2_000_000) - 1_000_000),
      )
      const assigned: Mapping = {}
      for (const { id } of some) {
        const line = lines[random(lines.length + 3)]
        if (line) assigned[id] = line.id
      }
      const { totalAssets, totalFunding, difference } = buildStatements(template, some, assigned)
      expect(difference.total).toBe(totalAssets - totalFunding)
      expect(difference.total).toBe(difference.trialBalance - difference.unassigned)
    }
  })
})
