import { useMemo, useRef, useState } from 'react'
import type { Mapping } from '../../../core/statements'
import { suggestLines } from '../../../core/suggest'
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
  const chart = useSession((state) => state.chart)
  const renamed = useSession((state) => state.renamed)
  const assign = useSession((state) => state.assign)
  const accept = useSession((state) => state.accept)
  const lastClicked = useRef<string | null>(null)
  const labels = useMemo(
    () => new Map(allLines(template).map((line) => [line.id, line.label])),
    [template],
  )

  const open = accounts.filter((account) => !mapping[account.id])
  // Renamed accounts are left out here, so that "accept all" never includes them.
  const known = new Map(renamed.map((entry) => [entry.id, entry]))
  const suggestions = suggestLines(
    template,
    chart,
    open.filter(({ id }) => !known.has(id)),
  )
  const suggestionCount = Object.keys(suggestions).length

  const suggestionFor = ({ id }: Account) => {
    const before = known.get(id)
    const line = before?.line ?? suggestions[id]
    const label = line && labels.get(line)
    if (!label) return undefined
    const hint = before && `Was called “${before.before}”. `
    return { label, hint, onAccept: () => assign([id], line) }
  }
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
      {open.length > 0 && (
        <div className="suggestions">
          {template.charts.length > 0 && <ChartSelect template={template} />}
          {suggestionCount > 0 && (
            <button type="button" className="primary" onClick={() => accept(suggestions)}>
              Accept {suggestionCount} {suggestionCount === 1 ? 'suggestion' : 'suggestions'}
            </button>
          )}
        </div>
      )}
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
            suggestion={suggestionFor(account)}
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

function ChartSelect({ template }: { template: Template }) {
  const chart = useSession((state) => state.chart)
  const chooseChart = useSession((state) => state.chooseChart)
  return (
    <select
      aria-label="Chart of accounts"
      value={chart ?? ''}
      onChange={({ target }) => chooseChart(target.value || null)}
    >
      <option value="">Other chart (names only)</option>
      {template.charts.map(({ id, name }) => (
        <option key={id} value={id}>
          {name}
        </option>
      ))}
    </select>
  )
}
