import type { Mapping } from './statements'
import { type Account, accountId } from './trialBalance'

/** What is remembered for next year: accounts and their lines, no amounts. */
export interface SavedMapping {
  format: 'trial-balance-mapping'
  version: 1
  template: string
  accounts: SavedAccount[]
}

export interface SavedAccount {
  number: string
  name: string
  line: string
}

export interface RenamedAccount {
  id: string
  number: string
  before: string
  now: string
  line: string
}

export interface AppliedMapping {
  mapping: Mapping
  /** Same number, different name: may be a different account, so not assigned. */
  renamed: RenamedAccount[]
  /** Saved accounts that the trial balance no longer has. */
  gone: SavedAccount[]
}

export function createSavedMapping(
  template: string,
  accounts: Account[],
  mapping: Mapping,
): SavedMapping {
  return {
    format: 'trial-balance-mapping',
    version: 1,
    template,
    accounts: accounts.flatMap(({ id, number, name }) => {
      const line = mapping[id]
      return line === undefined ? [] : [{ number, name, line }]
    }),
  }
}

export function applyMapping(saved: SavedMapping, accounts: Account[]): AppliedMapping {
  const byId = new Map(accounts.map((account) => [account.id, account]))
  const result: AppliedMapping = { mapping: {}, renamed: [], gone: [] }
  for (const entry of saved.accounts) {
    const account = byId.get(accountId(entry.number))
    if (!account) result.gone.push(entry)
    else if (sameName(account.name, entry.name)) result.mapping[account.id] = entry.line
    else {
      const { id, number, name } = account
      result.renamed.push({ id, number, before: entry.name, now: name, line: entry.line })
    }
  }
  return result
}

function sameName(a: string, b: string): boolean {
  const plain = (name: string) => name.toLowerCase().replace(/\s+/g, ' ').trim()
  return plain(a) === plain(b)
}
