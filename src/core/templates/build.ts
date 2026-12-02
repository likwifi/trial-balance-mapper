import type { Group, IncomeItem, Line } from './types'

/** Lines such as a profit or loss brought forward have no usual side. */
type Entry = [id: string, label: string, side?: 'either']

const toLines = (side: Line['side'], entries: Entry[]): Line[] =>
  entries.map(([id, label, own]) => ({ id, label, side: own ?? side }))

export const assetGroup = (id: string, label: string, entries: Entry[]): Group => ({
  id,
  label,
  lines: toLines('debit', entries),
})

export const fundingGroup = (id: string, label: string, entries: Entry[]): Group => ({
  id,
  label,
  lines: toLines('credit', entries),
})

export const income = (id: string, label: string, side?: 'either'): IncomeItem => ({
  kind: 'line',
  line: { id, label, side: side ?? 'credit' },
})

export const expense = (id: string, label: string): IncomeItem => ({
  kind: 'line',
  line: { id, label, side: 'debit' },
})

export const total = (id: string, label: string): IncomeItem => ({ kind: 'total', id, label })
