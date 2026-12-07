import ExcelJS from 'exceljs'
import { beforeAll, expect, test } from 'vitest'
import type { Account } from '../src/core/trialBalance'
import { buildReport } from '../src/main/report'

const account = (id: string, name: string, balance: number): Account => ({
  id,
  number: id,
  name,
  balance,
  rows: [1],
})

let book: ExcelJS.Workbook
beforeAll(async () => {
  const bytes = await buildReport({
    template: 'general',
    source: 'tb.csv',
    accounts: [
      account('1000', 'Cash', 150050),
      account('3000', 'Share capital', -100000),
      account('4000', 'Sales', -80050),
      account('6000', '=HYPERLINK("x")', 20000),
      account('9000', 'Mystery', 10000),
    ],
    mapping: { '1000': 'cash', '3000': 'capital', '4000': 'revenue', '6000': 'staff' },
    skipped: [{ row: 9, text: 'Total · 0', reason: 'Total line', problem: false }],
  })
  book = new ExcelJS.Workbook()
  await book.xlsx.load(bytes.slice().buffer)
})

function amount(sheet: string, label: string): { formula: string; result: unknown } {
  let found = { formula: '', result: undefined as unknown }
  book.getWorksheet(sheet)?.eachRow((row) => {
    const { formula, result } = row.getCell(2)
    if (row.getCell(1).value === label) found = { formula, result }
  })
  return found
}

test('has one sheet per statement, the accounts and the checks', () => {
  expect(book.worksheets.map((sheet) => sheet.name)).toEqual([
    'Balance sheet',
    'Profit and loss statement',
    'Accounts',
    'Checks',
  ])
})

test('statement lines are formulas over the accounts', () => {
  expect(amount('Balance sheet', 'Cash and cash equivalents')).toMatchObject({
    formula: 'SUMIFS(Accounts!$C:$C,Accounts!$E:$E,"cash")',
    result: 1500.5,
  })
  expect(amount('Balance sheet', 'Share capital').result).toBe(1000)
  expect(amount('Profit and loss statement', 'Staff costs').result).toBe(-200)
})

test('the profit in the balance sheet comes from the other statement', () => {
  const cell = amount('Balance sheet', 'Profit or loss for the year')
  expect(cell.formula).toMatch(/^'Profit and loss statement'!B\d+$/)
  expect(cell.result).toBe(600.5)
})

test('lists every account, also those without a line', () => {
  const sheet = book.getWorksheet('Accounts')
  expect(sheet?.rowCount).toBe(6)
  expect(sheet?.getRow(6).getCell(4).value).toBe('Not assigned')
})

test('account names are text, never formulas', () => {
  expect(book.getWorksheet('Accounts')?.getRow(5).getCell(2).value).toBe('=HYPERLINK("x")')
})

test('the checks explain the difference', () => {
  expect(amount('Checks', 'Assets minus equity and liabilities').result).toBe(-100)
  expect(amount('Checks', 'Accounts without a line').result).toBe(100)
  expect(amount('Checks', 'Trial balance total').result).toBe(0)
})

test('the checks list skipped rows', () => {
  const values = book.getWorksheet('Checks')?.getSheetValues().flat()
  expect(values).toContain('Total · 0')
})
