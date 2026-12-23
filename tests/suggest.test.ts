import { describe, expect, test } from 'vitest'
import { detectChart, suggestLines } from '../src/core/suggest'
import { allLines, templates } from '../src/core/templates'
import { general } from '../src/core/templates/general'
import { hgb } from '../src/core/templates/hgb'
import type { Account } from '../src/core/trialBalance'

const account = (id: string, name: string): Account => ({
  id,
  number: id,
  name,
  balance: 1,
  rows: [1],
})

test.each(templates)('every rule of $name points to an existing line', (template) => {
  const ids = new Set(allLines(template).map((line) => line.id))
  for (const chart of template.charts)
    for (const [from, to, line] of chart.ranges) {
      expect(ids).toContain(line)
      expect(from).toBeLessThanOrEqual(to)
    }
  for (const [, line] of template.words) expect(ids).toContain(line)
})

test('the ranges of a chart of accounts do not overlap', () => {
  for (const { ranges } of hgb.charts) {
    const sorted = [...ranges].sort((a, b) => a[0] - b[0])
    sorted.slice(1).forEach((range, i) => {
      expect(range[0]).toBeGreaterThan(sorted[i]?.[1] ?? 0)
    })
  }
})

describe('chart of accounts', () => {
  test('is recognised from what the accounts are called', () => {
    expect(detectChart(hgb, [account('1800', 'Bank'), account('4400', 'Erlöse 19% USt')])).toBe(
      'skr04',
    )
    expect(detectChart(hgb, [account('1200', 'Bank'), account('8400', 'Erlöse 19% USt')])).toBe(
      'skr03',
    )
  })

  test('stays open without evidence', () => {
    expect(detectChart(hgb, [account('77', 'Verschiedenes')])).toBeNull()
    expect(detectChart(general, [account('1800', 'Bank')])).toBeNull()
  })
})

describe('suggestions', () => {
  test('follow the account number', () => {
    const accounts = [
      account('650', 'BGA'),
      account('1200', 'Ford. LuL'),
      account('10001', 'Kunde A'),
    ]
    expect(suggestLines(hgb, 'skr04', accounts)).toEqual({
      '650': 'tangible',
      '1200': 'receivables',
      '10001': 'receivables',
    })
  })

  test('fall back to the name', () => {
    expect(suggestLines(hgb, null, [account('A1', 'Kasse Berlin')])).toEqual({ A1: 'cash' })
  })

  test('are not made for accounts that say nothing', () => {
    expect(suggestLines(hgb, 'skr04', [account('9000', 'Saldenvorträge')])).toEqual({})
  })

  test.each([
    ['Accumulated depreciation', 'tangible'],
    ['Depreciation expense', 'depreciation'],
    ['Accounts receivable', 'tradeReceivables'],
    ['Accounts payable', 'tradePayables'],
    ['VAT payable', 'taxPayable'],
    ['Income tax expense', 'incomeTax'],
    ['Interest received', 'financeIncome'],
    ['Bank loan interest', 'financeCosts'],
    ['Bank loan', 'longTermLoans'],
    ['Bank charges', 'otherExpenses'],
    ['Cash at bank', 'cash'],
    ['Accrued wages', 'otherLiabilities'],
    ['Wages and salaries', 'staff'],
    ['Prepaid insurance', 'otherAssets'],
    ['Insurance', 'otherExpenses'],
    ['Cost of goods sold', 'costOfSales'],
    ['Sales', 'revenue'],
    ['Office equipment', 'tangible'],
    ['Office supplies', 'otherExpenses'],
    ['Current account at bank', 'cash'],
    ['Plant and machinery', 'tangible'],
  ])('%s goes to %s', (name, line) => {
    expect(suggestLines(general, null, [account('1', name)])).toEqual({ '1': line })
  })
})
