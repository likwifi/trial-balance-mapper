import type { Account } from '../../../core/trialBalance'
import { formatBalance } from '../format'

interface Props {
  account: Account
  /** Label of the statement line, if the account has one. */
  line: string | undefined
}

export function AccountRow({ account, line }: Props) {
  return (
    <li className="account">
      <span className="number">{account.number}</span>
      <span className="name">
        {account.name}
        {line && <small>{line}</small>}
      </span>
      <span className="amount">{formatBalance(account.balance)}</span>
    </li>
  )
}
