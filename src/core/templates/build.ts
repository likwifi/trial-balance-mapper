import type { Group, IncomeItem, Line } from './types'

type Entry = [id: string, label: string]

const toLines = (side: Line['side'], entries: Entry[]): Line[] =>
  entries.map(([id, label]) => ({ id, label, side }))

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

export const income = (id: string, label: string): IncomeItem => ({
  kind: 'line',
  line: { id, label, side: 'credit' },
})

export const expense = (id: string, label: string): IncomeItem => ({
  kind: 'line',
  line: { id, label, side: 'debit' },
})

export const total = (id: string, label: string): IncomeItem => ({ kind: 'total', id, label })
