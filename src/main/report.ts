import ExcelJS from 'exceljs'
import type { Cents } from '../core/money'
import { buildStatements, type Mapping, type Statements } from '../core/statements'
import { allLines, findTemplate, type Group, type Template } from '../core/templates'
import type { Account, SkippedRow } from '../core/trialBalance'

export interface ReportInput {
  template: string
  /** Name of the trial balance file. */
  source: string
  accounts: Account[]
  mapping: Mapping
  skipped: SkippedRow[]
}

const MONEY = '#,##0.00;[Red]-#,##0.00'
const ACCOUNTS = 'Accounts'

/**
 * Writes the statements as an Excel workbook. Amounts are formulas over the
 * Accounts sheet, so a reader can trace each one or correct a line there.
 */
export async function buildReport(input: ReportInput): Promise<Uint8Array> {
  const template = findTemplate(input.template)
  if (!template) throw new Error(`Unknown template ${input.template}`)
  const statements = buildStatements(template, input.accounts, input.mapping)

  const book = new ExcelJS.Workbook()
  const balance = addSheet(book, template.titles.balance, [62, 18])
  const income = addSheet(book, template.titles.income, [62, 18])
  const accounts = addSheet(book, ACCOUNTS, [14, 44, 18, 58, 22])
  const checks = addSheet(book, 'Checks', [44, 18, 60])

  const profitCell = fillIncome(income, template, statements)
  const totals = fillBalance(balance, template, statements, profitCell)
  fillAccounts(accounts, template, input)
  fillChecks(checks, template, statements, totals, input)

  return new Uint8Array(await book.xlsx.writeBuffer())
}

function fillIncome(sheet: ExcelJS.Worksheet, template: Template, statements: Statements): string {
  addTitle(sheet, template.titles.income)
  let running: string[] = []
  let last = ''
  for (const item of template.income) {
    if (item.kind === 'line') {
      const amount = statements.lines[item.line.id]?.amount ?? 0
      running.push(addAmount(sheet, item.line.label, `-${lineSum(item.line.id)}`, amount))
    } else {
      last = addAmount(sheet, item.label, running.join('+'), statements.totals[item.id] ?? 0)
      styleTotal(sheet)
      running = [last]
    }
  }
  return `'${sheet.name}'!${last}`
}

function fillBalance(
  sheet: ExcelJS.Worksheet,
  template: Template,
  statements: Statements,
  profitCell: string,
): { assets: string; funding: string } {
  const addSide = (title: string, groups: Group[], sign: '' | '-', total: Cents) => {
    addTitle(sheet, title)
    const groupCells = groups.map((group) => {
      const add = (id: string, label: string) =>
        addAmount(sheet, label, sign + lineSum(id), statements.lines[id]?.amount ?? 0)

      const [only] = group.lines
      if (only && group.lines.length === 1 && group.id !== template.profitGroup) {
        const cell = add(only.id, only.label)
        const row = sheet.lastRow
        if (row) row.font = { bold: true }
        return cell
      }
      const heading = sheet.addRow([group.label])
      heading.font = { bold: true }
      const first = heading.number + 1
      for (const line of group.lines) add(line.id, line.label)
      if (group.id === template.profitGroup) {
        addAmount(sheet, template.profitLabel, profitCell, statements.profit)
      }
      const range = `B${first}:B${sheet.rowCount}`
      heading.getCell(2).value = formula(`SUM(${range})`, statements.groups[group.id] ?? 0)
      heading.getCell(2).numFmt = MONEY
      return `B${heading.number}`
    })
    const cell = addAmount(sheet, `${template.titles.total} ${title}`, groupCells.join('+'), total)
    styleTotal(sheet)
    sheet.addRow([])
    return `'${sheet.name}'!${cell}`
  }
  return {
    assets: addSide(template.titles.assets, template.assets, '', statements.totalAssets),
    funding: addSide(template.titles.funding, template.funding, '-', statements.totalFunding),
  }
}

function fillAccounts(sheet: ExcelJS.Worksheet, template: Template, input: ReportInput): void {
  const labels = lineLabels(template)
  sheet.addRow(['Account', 'Name', 'Balance (debit +)', 'Statement line', 'Line code']).font = {
    bold: true,
  }
  sheet.views = [{ state: 'frozen', ySplit: 1 }]
  for (const account of input.accounts) {
    const line = input.mapping[account.id] ?? ''
    const label = labels.get(line)
    const row = sheet.addRow([
      account.number,
      account.name,
      account.balance / 100,
      label ?? 'Not assigned',
      label ? line : '',
    ])
    row.getCell(3).numFmt = MONEY
  }
  sheet.autoFilter = { from: 'A1', to: `E${sheet.rowCount}` }
}

function fillChecks(
  sheet: ExcelJS.Worksheet,
  template: Template,
  statements: Statements,
  totals: { assets: string; funding: string },
  input: ReportInput,
): void {
  const { difference } = statements
  const amounts = `${ACCOUNTS}!$C:$C`
  const between = `ROUND(${totals.assets}-${totals.funding},2)`
  const missing = `SUMIFS(${amounts},${ACCOUNTS}!$D:$D,"Not assigned")`
  addTitle(sheet, 'Checks')
  sheet.addRow(['Trial balance file', input.source])
  addAmount(sheet, 'Assets minus equity and liabilities', between, difference.total)
  addAmount(sheet, 'Trial balance total', `ROUND(SUM(${amounts}),2)`, difference.trialBalance)
  addAmount(sheet, 'Accounts without a line', missing, difference.unassigned)
  sheet.addRow([])

  if (statements.unusual.length > 0) {
    const labels = lineLabels(template)
    addTitle(sheet, 'Lines with a balance on the unusual side')
    for (const id of statements.unusual) sheet.addRow([labels.get(id)])
    sheet.addRow([])
  }
  if (input.skipped.length > 0) {
    addTitle(sheet, 'Rows of the file that are not accounts')
    sheet.addRow(['Reason', 'Row', 'Content']).font = { bold: true }
    for (const { row, text, reason } of input.skipped) sheet.addRow([reason, row, text])
  }
}

function lineLabels(template: Template): Map<string, string> {
  return new Map(allLines(template).map((line) => [line.id, line.label]))
}

function addSheet(book: ExcelJS.Workbook, name: string, widths: number[]): ExcelJS.Worksheet {
  const sheet = book.addWorksheet(name, {
    pageSetup: { paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  })
  sheet.columns = widths.map((width) => ({ width }))
  return sheet
}

function addTitle(sheet: ExcelJS.Worksheet, title: string): void {
  sheet.addRow([title]).font = { bold: true, size: 14 }
}

/** Adds a labelled amount and returns the address of its cell. */
function addAmount(sheet: ExcelJS.Worksheet, label: string, text: string, cents: Cents): string {
  const row = sheet.addRow([label, formula(text, cents)])
  row.getCell(2).numFmt = MONEY
  return `B${row.number}`
}

function styleTotal(sheet: ExcelJS.Worksheet): void {
  sheet.lastRow?.eachCell((cell) => {
    cell.font = { bold: true }
    cell.border = { top: { style: 'thin' }, bottom: { style: 'double' } }
  })
}

function lineSum(id: string): string {
  return `SUMIFS(${ACCOUNTS}!$C:$C,${ACCOUNTS}!$E:$E,"${id}")`
}

/** A formula together with its value, for programs that do not recalculate. */
function formula(text: string, cents: Cents): ExcelJS.CellFormulaValue {
  return { formula: text, result: cents / 100 }
}
