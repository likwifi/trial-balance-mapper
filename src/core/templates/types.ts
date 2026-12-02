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
}
