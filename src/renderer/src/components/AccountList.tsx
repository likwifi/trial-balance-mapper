import { useMemo, useRef, useState } from 'react'
import type { Mapping } from '../../../core/statements'
import { allLines, type Template } from '../../../core/templates'
import type { Account } from '../../../core/trialBalance'
import { toggle } from '../selection'
import { useSession } from '../session'
import { AccountRow } from './AccountRow'

interface Props {
  accounts: Account[]
  template: Template
  mapping: Mapping
}

export function AccountList({ accounts, template, mapping }: Props) {
  const [showAll, setShowAll] = useState(false)
  const [search, setSearch] = useState('')
  const selected = useSession((state) => state.selected)
  const select = useSession((state) => state.select)
  const lastClicked = useRef<string | null>(null)
  const labels = useMemo(
    () => new Map(allLines(template).map((line) => [line.id, line.label])),
    [template],
  )

  const open = accounts.filter((account) => !mapping[account.id])
  const wanted = search.trim().toLowerCase()
  const shown = (showAll ? accounts : open).filter(({ number, name }) =>
    `${number} ${name}`.toLowerCase().includes(wanted),
  )
  const shownIds = shown.map(({ id }) => id)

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
      <div className="selection">
        {selected.length === 0 ? (
          <button type="button" className="plain" onClick={() => select(shownIds)}>
            Select all shown
          </button>
        ) : (
          <>
            {selected.length} selected. Choose “Assign” on a line.
            <button type="button" className="plain" onClick={() => select([])}>
              Clear
            </button>
          </>
        )}
      </div>
      <ul>
        {shown.map((account) => (
          <AccountRow
            key={account.id}
            account={account}
            line={labels.get(mapping[account.id] ?? '')}
            selected={selected.includes(account.id)}
            onToggle={(id, range) => {
              select(toggle(selected, id, shownIds, range ? lastClicked.current : null))
              lastClicked.current = id
            }}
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
