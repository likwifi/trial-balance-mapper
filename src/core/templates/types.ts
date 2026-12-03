export interface Line {
  id: string
  label: string
  /** The side on which this line normally has its balance. */
  side: 'debit' | 'credit' | 'either'
}

export interface Group {
  id: string
  label: string
  lines: Line[]
}

export type IncomeItem =
  | { kind: 'line'; line: Line }
  /** The sum of all lines above it. */
  | { kind: 'total'; id: string; label: string }

/** The layout of a balance sheet and a profit and loss statement. */
export interface Template {
  id: string
  name: string
  titles: { balance: string; assets: string; funding: string; income: string; total: string }
  assets: Group[]
  /** Equity and liabilities. */
  funding: Group[]
  /** The funding group that receives the profit, and what it is called there. */
  profitGroup: string
  profitLabel: string
  income: IncomeItem[]
  /** Charts of accounts whose numbers say where an account belongs. */
  charts: Chart[]
  /** Used when the number says nothing. The first match wins. */
  words: [pattern: RegExp, line: string][]
}

export interface Chart {
  id: string
  name: string
  ranges: Range[]
}

export type Range = [from: number, to: number, line: string]
