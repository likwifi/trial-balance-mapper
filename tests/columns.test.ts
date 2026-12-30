import { expect, test } from 'vitest'
import { guessColumns } from '../src/core/columns'

test('recognises German headers below a title', () => {
  const choice = guessColumns([
    ['Summen- und Saldenliste', null],
    [null],
    ['Konto-Nr.', 'Bezeichnung', 'Soll', 'Haben'],
    ['1800', 'Bank', '1.234,56', null],
  ])
  expect(choice).toEqual({
    headerRow: 2,
    account: 0,
    name: 1,
    amounts: 'debitCredit',
    debit: 2,
    credit: 3,
    balance: null,
    format: 'comma',
  })
})

test('recognises English headers', () => {
  const choice = guessColumns([
    ['Account No.', 'Account Name', 'Debit', 'Credit'],
    ['1000', 'Cash', '1,234.56', null],
  ])
  expect(choice).toMatchObject({ account: 0, name: 1, debit: 2, credit: 3, format: 'point' })
})

test('prefers the closing balance over the movements of the year', () => {
  const choice = guessColumns([['Konto', 'Name', 'Soll', 'Haben', 'Saldo']])
  expect(choice).toMatchObject({ amounts: 'balance', balance: 4 })
})

test('leaves unknown columns for the user to choose', () => {
  const choice = guessColumns([
    ['Foo', 'Bar', 'Baz'],
    ['1', 'x', '5'],
  ])
  expect(choice).toMatchObject({ headerRow: 0, account: null, amounts: 'balance', balance: null })
})

test('is not misled by a wordy line above the header', () => {
  const choice = guessColumns([
    ['Musterfirma GmbH', 'Berlin', 'Mandant 1001', 'EUR'],
    ['Konto', 'Name', 'Soll', 'Haben'],
  ])
  expect(choice).toMatchObject({ headerRow: 1, account: 0, debit: 2, credit: 3 })
})
