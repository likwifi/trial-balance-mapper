import { useMemo, useState } from 'react'
import type { Mapping } from '../../../core/statements'
import { allLines, type Template } from '../../../core/templates'
import type { Account } from '../../../core/trialBalance'
import { AccountRow } from './AccountRow'

interface Props {
  accounts: Account[]
  template: Template
  mapping: Mapping
}

export function AccountList({ accounts, template, mapping }: Props) {
  const [showAll, setShowAll] = useState(false)
  const [search, setSearch] = useState('')
  const labels = useMemo(
    () => new Map(allLines(template).map((line) => [line.id, line.label])),
    [template],
  )

  const open = accounts.filter((account) => !mapping[account.id])
  const wanted = search.trim().toLowerCase()
  const shown = (showAll ? accounts : open).filter(({ number, name }) =>
    `${number} ${name}`.toLowerCase().includes(wanted),
  )

  return (
    <section className="accounts" aria-label="Accounts">
      <div className="filters">
        <button type="button" aria-pressed={!showAll} onClick={() => setShowAll(false)}>
          To assign ({open.length})
        </button>
        <button type="button" aria-pressed={showAll} onClick={() => setShowAll(true)}>
          All ({accounts.length})
        </button>
        <input
          type="search"
          placeholder="Search number or name"
          aria-label="Search accounts"
          value={search}
          onChange={({ target }) => setSearch(target.value)}
        />
      </div>
      <ul>
        {shown.map((account) => (
          <AccountRow
            key={account.id}
            account={account}
            line={labels.get(mapping[account.id] ?? '')}
          />
        ))}
      </ul>
      {shown.length === 0 && (
        <p className="empty muted">
          {wanted ? 'No account matches the search.' : 'Every account has a line.'}
        </p>
      )}
    </section>
  )
}
