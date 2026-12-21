import { describe, expect, test } from 'vitest'
import { describeChecks } from '../src/core/checks'
import type { Statements } from '../src/core/statements'
import type { SkippedRow } from '../src/core/trialBalance'

const statements = (difference: Partial<Statements['difference']>, unassigned = 0) =>
  ({
    difference: { total: 0, trialBalance: 0, unassigned: 0, ...difference },
    unassigned: Array.from({ length: unassigned }),
  }) as Statements
const skipped = (problem: boolean): SkippedRow => ({ row: 4, text: 'x', reason: 'r', problem })

test('all is well', () => {
  expect(describeChecks(statements({}), [skipped(false)])).toEqual({
    done: true,
    headline: 'The balance sheet balances and every account has a line.',
    reasons: [],
  })
})

describe('what is still open', () => {
  test('accounts without a line, with their effect', () => {
    const result = describeChecks(statements({ total: -5000, unassigned: 5000 }, 2), [])
    expect(result).toEqual({
      done: false,
      headline: 'Assets and equity and liabilities differ by 50.00.',
      reasons: ['2 accounts have no line yet (50.00 Dr).'],
    })
  })

  test('accounts without a line are not hidden by a balance of zero', () => {
    const result = describeChecks(statements({}, 1), [])
    expect(result.done).toBe(false)
    expect(result.headline).toBe('The balance sheet balances, but it is not complete.')
    expect(result.reasons).toEqual(['1 account has no line yet (0.00).'])
  })

  test('a trial balance that does not add up', () => {
    const result = describeChecks(statements({ total: -300, trialBalance: -300 }), [])
    expect(result.reasons).toEqual([
      'The trial balance itself is out by 3.00 Cr. Assigning accounts cannot fix that.',
    ])
  })

  test('rows that could not be used', () => {
    const result = describeChecks(statements({}), [skipped(true), skipped(false)])
    expect(result.done).toBe(false)
    expect(result.reasons).toEqual(['Row 4 of the file was left out: r.'])
  })
})
