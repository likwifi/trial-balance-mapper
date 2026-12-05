import { describe, expect, test } from 'vitest'
import { applyMapping, createSavedMapping } from '../src/core/savedMapping'
import type { Account } from '../src/core/trialBalance'
import { parseMapping, serialiseMapping } from '../src/main/mappingFile'

const account = (number: string, name: string): Account => ({
  id: number.replace(/^0+/, ''),
  number,
  name,
  balance: 100,
  rows: [1],
})
const lastYear = [account('0650', 'Office equipment'), account('1800', 'Bank'), account('9', 'Old')]
const saved = createSavedMapping('hgb', lastYear, {
  '650': 'tangible',
  '1800': 'cash',
  '9': 'cash',
})

test('survives being written and read', () => {
  expect(parseMapping(serialiseMapping(saved))).toEqual(saved)
})

test('remembers nothing but number, name and line', () => {
  expect(saved.accounts[0]).toEqual({ number: '0650', name: 'Office equipment', line: 'tangible' })
})

test('leaves out accounts without a line', () => {
  expect(createSavedMapping('hgb', lastYear, { '1800': 'cash' }).accounts).toHaveLength(1)
})

describe('applied to a new year', () => {
  const thisYear = [
    account('650', 'Office equipment'),
    account('1800', 'Loan'),
    account('5', 'New'),
  ]
  const result = applyMapping(saved, thisYear)

  test('assigns known accounts', () => {
    expect(result.mapping).toEqual({ '650': 'tangible' })
  })

  test('does not trust a number that now has another name', () => {
    expect(result.renamed).toEqual([
      { id: '1800', number: '1800', before: 'Bank', now: 'Loan', line: 'cash' },
    ])
  })

  test('reports accounts that are gone', () => {
    expect(result.gone.map((entry) => entry.number)).toEqual(['9'])
  })
})

test('spelling and spacing do not make a new name', () => {
  const result = applyMapping(saved, [account('1800', ' BANK ')])
  expect(result.mapping).toEqual({ '1800': 'cash' })
})

test.each([
  ['not json', 'not a mapping'],
  ['{"format":"something-else"}', 'not a mapping'],
  [JSON.stringify({ ...saved, version: 2 }), 'newer version'],
  [JSON.stringify({ ...saved, template: 'gone' }), 'layout'],
  [JSON.stringify({ ...saved, accounts: [{ number: '1', name: 'a', line: 'x' }] }), 'line "x"'],
])('refuses %s', (text, message) => {
  expect(() => parseMapping(text)).toThrow(message)
})
