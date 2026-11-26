import type { ColumnChoice } from './columns'
import { type Cell, type Cents, parseAmount } from './money'

export interface Account {
  /** The number without leading zeros, because Excel drops those. */
  id: string
  /** The number as written in the file. */
  number: string
  name: string
  /** Debit positive, credit negative. */
  balance: Cents
  /** File rows, starting at 1. */
  rows: number[]
}

export interface SkippedRow {
  row: number
  text: string
  reason: string
  /** True when money may be missing because of this row. */
  problem: boolean
}

export interface TrialBalance {
  accounts: Account[]
  skipped: SkippedRow[]
}

const TOTAL = /^(summe|gesamt|zwischensumme|total|sub-?total|sum)\b/i

/** Every row with content ends up in an account or in `skipped`. */
export function readTrialBalance(rows: Cell[][], choice: ColumnChoice): TrialBalance {
  const accounts = new Map<string, Account>()
  const skipped: SkippedRow[] = []

  for (const [index, cells] of rows.entries()) {
    if (index <= choice.headerRow || cells.every(isBlank)) continue
    const row = index + 1
    const number = textAt(cells, choice.account)
    const name = textAt(cells, choice.name)
    const amount = readBalance(cells, choice)
    const skip = skipReason(number, name, amount)
    if (skip || amount.kind !== 'amount') {
      const text = cells.filter((cell) => !isBlank(cell)).join(' · ')
      skipped.push({ row, text, reason: skip?.reason ?? '', problem: skip?.problem ?? true })
      continue
    }

    const id = accountId(number)
    const known = accounts.get(id)
    if (known) {
      known.balance += amount.cents
      known.rows.push(row)
    } else {
      accounts.set(id, { id, number, name, balance: amount.cents, rows: [row] })
    }
  }
  return { accounts: [...accounts.values()], skipped }
}

function skipReason(
  number: string,
  name: string,
  amount: Amount,
): Pick<SkippedRow, 'reason' | 'problem'> | null {
  if (TOTAL.test(number) || (!number && TOTAL.test(name)))
    return { reason: 'Total line', problem: false }
  if (amount.kind === 'missing') return { reason: 'No amount', problem: false }
  if (amount.kind === 'unreadable')
    return { reason: `Cannot read the amount "${amount.text}"`, problem: true }
  if (!number) return { reason: 'No account number', problem: true }
  return null
}

export function accountId(number: string): string {
  return /^\d+$/.test(number) ? number.replace(/^0+(?=\d)/, '') : number.toUpperCase()
}

type Amount =
  { kind: 'amount'; cents: Cents } | { kind: 'missing' } | { kind: 'unreadable'; text: string }

function readBalance(cells: Cell[], choice: ColumnChoice): Amount {
  if (choice.amounts === 'balance') {
    const cell = cellAt(cells, choice.balance)
    // German programs write S (Soll, debit) or H (Haben, credit) after the amount.
    const marked = typeof cell === 'string' ? /^(.*\d.*?)\s*([SH])$/i.exec(cell.trim()) : null
    if (!marked?.[1]) return readAmount(cell, choice)
    const amount = readAmount(marked[1], choice)
    if (amount.kind !== 'amount' || marked[2]?.toUpperCase() === 'S') return amount
    return { kind: 'amount', cents: 0 - amount.cents }
  }
  const debit = readAmount(cellAt(cells, choice.debit), choice)
  const credit = readAmount(cellAt(cells, choice.credit), choice)
  if (debit.kind === 'unreadable') return debit
  if (credit.kind === 'unreadable') return credit
  if (debit.kind === 'missing' && credit.kind === 'missing') return debit
  const cents = (amount: Amount) => (amount.kind === 'amount' ? amount.cents : 0)
  return { kind: 'amount', cents: cents(debit) - cents(credit) }
}

function readAmount(cell: Cell, choice: ColumnChoice): Amount {
  if (isBlank(cell) || cell === '-') return { kind: 'missing' }
  const cents = parseAmount(cell, choice.format)
  return cents === null ? { kind: 'unreadable', text: String(cell) } : { kind: 'amount', cents }
}

function isBlank(cell: Cell): boolean {
  return cell === null || String(cell).trim() === ''
}

function cellAt(cells: Cell[], column: number | null): Cell {
  return column === null ? null : (cells[column] ?? null)
}

function textAt(cells: Cell[], column: number | null): string {
  return String(cellAt(cells, column) ?? '').trim()
}
