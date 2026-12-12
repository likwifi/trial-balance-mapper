import { useMemo } from 'react'
import type { ColumnChoice } from '../../../core/columns'
import { type Cell, formatCents } from '../../../core/money'
import { readTrialBalance, type TrialBalance } from '../../../core/trialBalance'
import { useSession } from '../session'

const PREVIEW_ROWS = 200
const NO_ROWS: Cell[][] = []

type ColumnField = 'account' | 'name' | 'balance' | 'debit' | 'credit'

export function ImportScreen() {
  const { file, sheet, columns, chooseSheet, changeColumns, confirmImport, closeFile } =
    useSession()
  const rows = file?.sheets[sheet]?.rows ?? NO_ROWS
  const result = useMemo(() => (columns ? readTrialBalance(rows, columns) : null), [rows, columns])
  if (!file || !columns || !result) return null

  const amountsChosen =
    columns.amounts === 'balance'
      ? columns.balance !== null
      : columns.debit !== null && columns.credit !== null
  const ready = columns.account !== null && amountsChosen && result.accounts.length > 0

  const columnSelect = (label: string, field: ColumnField, optional = false) => (
    <label>
      {label}
      <select
        value={columns[field] ?? ''}
        onChange={({ target }) =>
          changeColumns({ [field]: target.value === '' ? null : Number(target.value) })
        }
      >
        <option value="">{optional ? '(none)' : 'Choose a column'}</option>
        {columnNames(rows, columns.headerRow).map((name, index) => (
          <option key={name} value={index}>
            {name}
          </option>
        ))}
      </select>
    </label>
  )

  return (
    <main className="import">
      <form
        onSubmit={(event) => {
          event.preventDefault()
          confirmImport()
        }}
      >
        <h1>Check the columns</h1>
        {file.sheets.length > 1 && (
          <label>
            Sheet
            <select value={sheet} onChange={({ target }) => chooseSheet(Number(target.value))}>
              {file.sheets.map(({ name }, index) => (
                <option key={name} value={index}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        )}
        <label>
          Row with the column names
          <input
            type="number"
            min={1}
            max={rows.length}
            value={columns.headerRow + 1}
            onChange={({ target }) =>
              changeColumns({ headerRow: Math.max(0, target.valueAsNumber - 1 || 0) })
            }
          />
        </label>
        {columnSelect('Account number', 'account')}
        {columnSelect('Account name', 'name', true)}
        <label>
          Amounts
          <select
            value={columns.amounts}
            onChange={({ target }) =>
              changeColumns({ amounts: target.value as ColumnChoice['amounts'] })
            }
          >
            <option value="balance">One balance column</option>
            <option value="debitCredit">Debit and credit columns</option>
          </select>
        </label>
        {columns.amounts === 'balance' ? (
          columnSelect('Balance', 'balance')
        ) : (
          <>
            {columnSelect('Debit', 'debit')}
            {columnSelect('Credit', 'credit')}
          </>
        )}
        <label>
          Number format
          <select
            value={columns.format}
            onChange={({ target }) =>
              changeColumns({ format: target.value as ColumnChoice['format'] })
            }
          >
            <option value="comma">1.234,56</option>
            <option value="point">1,234.56</option>
          </select>
        </label>
        <div className="actions">
          <button type="submit" className="primary" disabled={!ready}>
            Continue
          </button>
          <button type="button" onClick={closeFile}>
            Cancel
          </button>
        </div>
      </form>
      <section className="preview" aria-label="Preview">
        <div className="summary">
          <h2>{file.name}</h2>
          {ready ? (
            <Summary result={result} />
          ) : (
            <p className="muted">Choose the account and amount columns to continue.</p>
          )}
        </div>
        <Preview rows={rows} columns={columns} result={result} />
      </section>
    </main>
  )
}

function Summary({ result }: { result: TrialBalance }) {
  const total = result.accounts.reduce((sum, account) => sum + account.balance, 0)
  const problems = result.skipped.filter((entry) => entry.problem)
  return (
    <>
      <p>
        {result.accounts.length} accounts.{' '}
        {total === 0
          ? 'Debits and credits are equal.'
          : `Debits and credits differ by ${formatCents(total)}.`}
      </p>
      {problems.length > 0 && (
        <ul className="problems">
          {problems.slice(0, 5).map(({ row, reason }) => (
            <li key={row}>
              Row {row} is left out: {reason}
            </li>
          ))}
          {problems.length > 5 && <li>and {problems.length - 5} more rows</li>}
        </ul>
      )}
    </>
  )
}

interface PreviewProps {
  rows: Cell[][]
  columns: ColumnChoice
  result: TrialBalance
}

function Preview({ rows, columns, result }: PreviewProps) {
  const skipped = new Map(result.skipped.map((entry) => [entry.row, entry]))
  const amounts =
    columns.amounts === 'balance' ? [columns.balance] : [columns.debit, columns.credit]
  const used = [columns.account, columns.name, ...amounts]
  const width = Math.max(...rows.slice(0, PREVIEW_ROWS).map((row) => row.length))

  const rowClass = (index: number) => {
    if (index < columns.headerRow) return 'above'
    if (index === columns.headerRow) return 'header'
    const entry = skipped.get(index + 1)
    if (entry) return entry.problem ? 'problem' : 'passed-over'
    return undefined
  }

  return (
    // biome-ignore lint/a11y/noNoninteractiveTabindex: lets the keyboard scroll the table
    <div className="table" tabIndex={0}>
      <table>
        <tbody>
          {rows.slice(0, PREVIEW_ROWS).map((row, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: the position is the row's identity
            <tr key={index} className={rowClass(index)} title={skipped.get(index + 1)?.reason}>
              <th scope="row">{index + 1}</th>
              {Array.from({ length: width }, (_, column) => (
                <td
                  // biome-ignore lint/suspicious/noArrayIndexKey: the position is the column's identity
                  key={column}
                  className={[used.includes(column) && 'used', amounts.includes(column) && 'amount']
                    .filter(Boolean)
                    .join(' ')}
                >
                  {row[column]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** Header texts, with the position added so that each one is unique. */
function columnNames(rows: Cell[][], headerRow: number): string[] {
  const width = Math.max(0, ...rows.slice(headerRow, headerRow + 20).map((row) => row.length))
  return Array.from({ length: width }, (_, index) => {
    const name = rows[headerRow]?.[index]
    return name === null || name === undefined ? `Column ${index + 1}` : `${index + 1}: ${name}`
  })
}
