import { useDroppable } from '@dnd-kit/core'
import { useState } from 'react'
import { formatBalance } from '../../../core/formatBalance'
import { formatCents } from '../../../core/money'
import type { Statements } from '../../../core/statements'
import type { Line } from '../../../core/templates'
import { breakNicely } from '../label'
import { useSession } from '../session'

interface Props {
  line: Line
  statements: Statements
  strong?: boolean
}

export function StatementLine({ line, statements, strong = false }: Props) {
  const assign = useSession((state) => state.assign)
  const selected = useSession((state) => state.selected)
  const [open, setOpen] = useState(false)
  const { amount, accounts } = statements.lines[line.id] ?? { amount: 0, accounts: [] }
  const count = accounts.length
  const { setNodeRef, isOver } = useDroppable({ id: line.id })
  const className = ['row line', strong && 'strong', isOver && 'over'].filter(Boolean).join(' ')

  return (
    <>
      <div ref={setNodeRef} className={className}>
        <button
          type="button"
          className="label"
          aria-expanded={count > 0 ? open : undefined}
          disabled={count === 0}
          onClick={() => setOpen(!open)}
        >
          {breakNicely(line.label)}
          {count > 0 && <span className="count">{count}</span>}
          {statements.unusual.includes(line.id) && (
            <span className="unusual">
              {line.side === 'debit' ? 'has a credit balance' : 'has a debit balance'}
            </span>
          )}
        </button>
        {selected.length > 0 && (
          <button
            type="button"
            className="plain"
            aria-label={`Assign to ${line.label}`}
            onClick={() => assign(selected, line.id)}
          >
            Assign
          </button>
        )}
        <span className="amount">{count > 0 ? formatCents(amount) : '–'}</span>
      </div>
      {open && count > 0 && (
        <ul className="members">
          {accounts.map((account) => (
            <li key={account.id}>
              <span className="number">{account.number}</span>
              <span className="name">{account.name}</span>
              <span className="amount">{formatBalance(account.balance)}</span>
              <button
                type="button"
                className="plain"
                aria-label={`Take ${account.number} ${account.name} off this line`}
                onClick={() => assign([account.id], null)}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
