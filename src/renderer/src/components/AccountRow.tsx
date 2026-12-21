import { useDraggable } from '@dnd-kit/core'
import { formatBalance } from '../../../core/formatBalance'
import type { Account } from '../../../core/trialBalance'

interface Props {
  account: Account
  /** Label of the statement line, if the account has one. */
  line: string | undefined
  /** Shown while the account has no line. */
  suggestion: { label: string; hint?: string; onAccept: () => void } | undefined
  selected: boolean
  onToggle: (id: string, range: boolean) => void
}

export function AccountRow({ account, line, suggestion, selected, onToggle }: Props) {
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
        {!line && suggestion && (
          <small>
            {suggestion.hint}
            <button
              type="button"
              className="plain"
              aria-label={`Assign ${account.number} ${account.name} to ${suggestion.label}`}
              onClick={suggestion.onAccept}
            >
              {suggestion.label}?
            </button>
          </small>
        )}
      </span>
      <span className="amount">{formatBalance(account.balance)}</span>
    </li>
  )
}
