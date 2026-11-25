import { type Cell, detectNumberFormat, type NumberFormat } from './money'

/** Which columns of a sheet hold what. Column and row numbers start at 0. */
export interface ColumnChoice {
  headerRow: number
  account: number | null
  name: number | null
  /** One signed balance column, or separate debit and credit columns. */
  amounts: 'balance' | 'debitCredit'
  balance: number | null
  debit: number | null
  credit: number | null
  format: NumberFormat
}

type Role = 'account' | 'name' | 'balance' | 'debit' | 'credit'

/** Lower case, letters only. Earlier entries win over later ones. */
const HEADERS: Record<Role, string[]> = {
  account: [
    ...['kontonummer', 'kontonr', 'ktonr', 'konto', 'kto', 'sachkonto'],
    ...['accountnumber', 'accountno', 'accountnr', 'accountcode', 'account', 'code', 'nr', 'no'],
  ],
  name: [
    ...['kontobezeichnung', 'kontenbezeichnung', 'bezeichnung', 'beschriftung', 'kontoname'],
    ...['accountname', 'accountdescription', 'description', 'name', 'accounttitle'],
  ],
  balance: [
    ...['schlusssaldo', 'endsaldo', 'saldo', 'closingbalance', 'endingbalance', 'balance'],
    ...['netbalance', 'net', 'betrag', 'amount'],
  ],
  debit: ['saldosoll', 'sollsaldo', 'soll', 'closingdebit', 'debit', 'debits', 'dr'],
  credit: ['saldohaben', 'habensaldo', 'haben', 'closingcredit', 'credit', 'credits', 'cr'],
}

const MAX_HEADER_ROW = 30

export function guessColumns(rows: Cell[][]): ColumnChoice {
  let headerRow = rows.slice(0, MAX_HEADER_ROW).findIndex((row) => {
    const has = (role: Role) => findColumn(row, role) !== null
    return has('account') && (has('balance') || (has('debit') && has('credit')))
  })
  if (headerRow < 0) headerRow = Math.max(0, firstFullRow(rows))

  const header = rows[headerRow] ?? []
  const balance = findColumn(header, 'balance')
  const debit = findColumn(header, 'debit')
  const credit = findColumn(header, 'credit')
  const choice: ColumnChoice = {
    headerRow,
    account: findColumn(header, 'account'),
    name: findColumn(header, 'name'),
    amounts: balance === null && debit !== null && credit !== null ? 'debitCredit' : 'balance',
    balance,
    debit,
    credit,
    format: 'comma',
  }
  return { ...choice, format: detectFormat(rows, choice) }
}

/** The number format of the chosen amount columns. */
export function detectFormat(rows: Cell[][], choice: ColumnChoice): NumberFormat {
  const columns = choice.amounts === 'balance' ? [choice.balance] : [choice.debit, choice.credit]
  return detectNumberFormat(
    rows
      .slice(choice.headerRow + 1)
      .flatMap((row) => columns.map((column) => (column === null ? null : (row[column] ?? null)))),
  )
}

function findColumn(header: Cell[], role: Role): number | null {
  const cells = header.map((cell) =>
    String(cell ?? '')
      .toLowerCase()
      .replace(/[^a-zäöüß]/g, ''),
  )
  for (const word of HEADERS[role]) {
    const index = cells.indexOf(word)
    if (index >= 0) return index
  }
  return null
}

function firstFullRow(rows: Cell[][]): number {
  return rows
    .slice(0, MAX_HEADER_ROW)
    .findIndex((row) => row.filter((cell) => typeof cell === 'string').length >= 3)
}
