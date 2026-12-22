import { beforeEach, describe, expect, test } from 'vitest'
import { currentMapping, hasUnsavedWork, useSession } from '../src/renderer/src/session'

const rows = [
  ['Konto', 'Name', 'Saldo'],
  ['1800', 'Bank', '100,00'],
  ['4400', 'Erlöse', '-60,00'],
  ['2900', 'Gezeichnetes Kapital', '-40,00'],
]
const session = () => useSession.getState()
const mapping = () => currentMapping(session())

beforeEach(() => {
  session().chooseTemplate('hgb')
  session().openFile('tb.csv', [{ name: 'tb.csv', rows }])
  session().confirmImport()
})

test('importing recognises the chart of accounts but assigns nothing', () => {
  expect(session().trialBalance?.accounts).toHaveLength(3)
  expect(session().chart).toBe('skr04')
  expect(mapping()).toEqual({})
})

test('changing a column detects the number format again', () => {
  const points = [
    ['Konto', 'Name', 'Saldo', 'Other'],
    ['1', 'a', '1,50', '1.50'],
  ]
  session().openFile('tb.csv', [{ name: 'tb.csv', rows: points }])
  expect(session().columns?.format).toBe('comma')
  session().changeColumns({ balance: 3 })
  expect(session().columns?.format).toBe('point')
  session().changeColumns({ format: 'comma' })
  expect(session().columns?.format).toBe('comma')
})

describe('assigning', () => {
  test('assigns several accounts and clears the selection', () => {
    session().select(['1800', '4400'])
    session().assign(['1800', '4400'], 'cash')
    expect(mapping()).toEqual({ '1800': 'cash', '4400': 'cash' })
    expect(session().selected).toEqual([])
  })

  test('takes an account off its line', () => {
    session().assign(['1800'], 'cash')
    session().assign(['1800'], null)
    expect(mapping()).toEqual({})
  })

  test('can be undone and redone step by step', () => {
    session().assign(['1800'], 'cash')
    session().assign(['4400'], 'revenue')
    session().undo()
    expect(mapping()).toEqual({ '1800': 'cash' })
    session().redo()
    expect(mapping()).toEqual({ '1800': 'cash', '4400': 'revenue' })
  })

  test('something new after undoing replaces what was undone', () => {
    session().assign(['1800'], 'cash')
    session().undo()
    session().assign(['4400'], 'revenue')
    session().redo()
    expect(mapping()).toEqual({ '4400': 'revenue' })
  })

  test('accepting suggestions leaves existing decisions alone', () => {
    session().assign(['1800'], 'securities')
    session().accept({ '1800': 'cash', '4400': 'revenue' })
    expect(mapping()).toEqual({ '1800': 'securities', '4400': 'revenue' })
  })
})

test('each layout keeps its own assignments', () => {
  session().assign(['1800'], 'cash')
  session().chooseTemplate('general')
  expect(mapping()).toEqual({})
  session().chooseTemplate('hgb')
  expect(mapping()).toEqual({ '1800': 'cash' })
})

test('undo goes back to the layout in which the change was made', () => {
  session().assign(['1800'], 'cash')
  session().chooseTemplate('general')
  session().undo()
  expect(session().template).toBe('hgb')
  expect(mapping()).toEqual({})
  session().chooseTemplate('general')
  session().redo()
  expect(session().template).toBe('hgb')
  expect(mapping()).toEqual({ '1800': 'cash' })
})

test('a saved mapping switches to its layout and tells what it could not assign', () => {
  session().applySaved({
    format: 'trial-balance-mapping',
    version: 1,
    template: 'general',
    accounts: [
      { number: '1800', name: 'Bank', line: 'cash' },
      { number: '4400', name: 'Miete', line: 'otherExpenses' },
      { number: '77', name: 'Alt', line: 'cash' },
    ],
  })
  expect(session().template).toBe('general')
  expect(mapping()).toEqual({ '1800': 'cash' })
  expect(session().renamed.map((entry) => entry.id)).toEqual(['4400'])
  expect(session().notice?.text).toBe(
    '1 account assigned. 1 has a new name and needs a look. 1 saved account is not in this file.',
  )
})

test('knows whether there is unsaved work', () => {
  expect(hasUnsavedWork(session())).toBe(false)
  session().assign(['1800'], 'cash')
  expect(hasUnsavedWork(session())).toBe(true)
  session().markSaved('hgb', mapping())
  expect(hasUnsavedWork(session())).toBe(false)
  session().undo()
  expect(hasUnsavedWork(session())).toBe(false) // nothing assigned, nothing to lose
})

test('work done while a file is being saved stays unsaved', () => {
  session().assign(['1800'], 'cash')
  const written = mapping()
  session().assign(['4400'], 'revenue')
  session().markSaved('hgb', written)
  expect(hasUnsavedWork(session())).toBe(true)
})

test('unsaved work in another layout counts too', () => {
  session().assign(['1800'], 'cash')
  session().chooseTemplate('general')
  expect(hasUnsavedWork(session())).toBe(true)
})

test('opening another file starts over', () => {
  session().assign(['1800'], 'cash')
  session().openFile('b.csv', [{ name: 'b.csv', rows }])
  expect(session().trialBalance).toBeNull()
  expect(mapping()).toEqual({})
})
