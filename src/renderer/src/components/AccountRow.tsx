import { useDraggable } from '@dnd-kit/core'
import type { Account } from '../../../core/trialBalance'
import { formatBalance } from '../format'

interface Props {
  account: Account
  /** Label of the statement line, if the account has one. */
  line: string | undefined
}

export function AccountRow({ account, line }: Props) {
  // Dragging needs a pointer. The keyboard has its own way to assign accounts.
  const { setNodeRef, listeners, isDragging } = useDraggable({ id: account.id })
  return (
    <li ref={setNodeRef} className={isDragging ? 'account dragging' : 'account'} {...listeners}>
      <span className="number">{account.number}</span>
      <span className="name">
        {account.name}
        {line && <small>{line}</small>}
      </span>
      <span className="amount">{formatBalance(account.balance)}</span>
    </li>
  )
}
