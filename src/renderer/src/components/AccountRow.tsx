import { useDraggable } from '@dnd-kit/core'
import type { Account } from '../../../core/trialBalance'
import { formatBalance } from '../format'

interface Props {
  account: Account
  /** Label of the statement line, if the account has one. */
  line: string | undefined
  selected: boolean
  onToggle: (id: string, range: boolean) => void
}

export function AccountRow({ account, line, selected, onToggle }: Props) {
  // Dragging needs a pointer. The keyboard has its own way to assign accounts.
  const { setNodeRef, listeners, isDragging } = useDraggable({ id: account.id })
  return (
    <li ref={setNodeRef} className={isDragging ? 'account dragging' : 'account'} {...listeners}>
      <input
        type="checkbox"
        aria-label={`Select ${account.number} ${account.name}`}
        checked={selected}
        // Clicking reports the shift key, which a change event does not.
        onClick={(event) => onToggle(account.id, event.shiftKey)}
        readOnly
      />
      <span className="number">{account.number}</span>
      <span className="name">
        {account.name}
        {line && <small>{line}</small>}
      </span>
      <span className="amount">{formatBalance(account.balance)}</span>
    </li>
  )
}
