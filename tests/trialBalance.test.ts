import { describe, expect, test } from 'vitest'
import type { ColumnChoice } from '../src/core/columns'
import { readTrialBalance } from '../src/core/trialBalance'

const byBalance: ColumnChoice = {
  headerRow: 0,
  account: 0,
  name: 1,
  amounts: 'balance',
  balance: 2,
  debit: null,
  credit: null,
  format: 'comma',
}
const byDebitCredit: ColumnChoice = {
  ...byBalance,
  amounts: 'debitCredit',
  balance: null,
  debit: 2,
  credit: 3,
}
const header = ['Konto', 'Name', 'Soll', 'Haben']

describe('balances', () => {
  test('debits are positive and credits negative', () => {
    const { accounts } = readTrialBalance(
      [header, ['1800', 'Bank', '10,00', null], ['2900', 'Kapital', null, '10,00']],
      byDebitCredit,
    )
    expect(accounts).toEqual([
      { id: '1800', number: '1800', name: 'Bank', balance: 1000, rows: [2] },
      { id: '2900', number: '2900', name: 'Kapital', balance: -1000, rows: [3] },
    ])
  })

  test('reads S and H after the amount as debit and credit', () => {
    const { accounts } = readTrialBalance(
      [header, ['1', 'a', '5,00 S'], ['2', 'b', '5,00 H'], ['3', 'c', '5,00h']],
      byBalance,
    )
    expect(accounts.map((account) => account.balance)).toEqual([500, -500, -500])
  })

  test('adds up repeated accounts, however Excel wrote the number', () => {
    const { accounts } = readTrialBalance(
      [header, ['0200', 'Land', '5,00'], [200, 'Land', '2,50']],
      byBalance,
    )
    expect(accounts).toEqual([
      { id: '200', number: '0200', name: 'Land', balance: 750, rows: [2, 3] },
    ])
  })
})

describe('skipped rows', () => {
  const reasons = (rows: (string | null)[][], choice = byBalance) =>
    readTrialBalance([header, ...rows], choice).skipped

  test('totals and headings are expected', () => {
    expect(
      reasons([
        ['Summe', null, '5,00'],
        [null, 'Total', '5,00'],
        ['Klasse 1', null, null],
      ]),
    ).toEqual([
      { row: 2, text: 'Summe · 5,00', reason: 'Total line', problem: false },
      { row: 3, text: 'Total · 5,00', reason: 'Total line', problem: false },
      { row: 4, text: 'Klasse 1', reason: 'No amount', problem: false },
    ])
  })

  test('amounts that would get lost are problems', () => {
    expect(
      reasons([
        [null, 'Bank', '5,00'],
        ['1', 'a', '5.00'],
      ]),
    ).toEqual([
      { row: 2, text: 'Bank · 5,00', reason: 'No account number', problem: true },
      { row: 3, text: '1 · a · 5.00', reason: 'Cannot read the amount "5.00"', problem: true },
    ])
  })

  test('blank rows are ignored', () => {
    expect(reasons([[null, null, null], []])).toEqual([])
  })

  test('an account with zero in it is an account', () => {
    const { accounts } = readTrialBalance([header, ['1', 'a', '0,00', null]], byDebitCredit)
    expect(accounts[0]?.balance).toBe(0)
  })
})

test('every row with content is used once', () => {
  const rows = [
    header,
    ['1', 'a', '1,00'],
    ['1', 'a', '1,00'],
    ['x', 'b', '?'],
    [],
    ['Summe', '', '2,00'],
  ]
  const { accounts, skipped } = readTrialBalance(rows, byBalance)
  const used = [
    ...accounts.flatMap((account) => account.rows),
    ...skipped.map((entry) => entry.row),
  ]
  expect(used.sort()).toEqual([2, 3, 4, 6])
})
