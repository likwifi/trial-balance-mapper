import type { Cell } from './money'
import type { SavedMapping } from './savedMapping'
import type { Mapping } from './statements'
import type { Account, SkippedRow } from './trialBalance'

export interface Sheet {
  name: string
  /** Every row of the file, blank ones included, so index + 1 is the row number. */
  rows: Cell[][]
}

export interface ReportInput {
  template: string
  /** Name of the trial balance file. */
  source: string
  accounts: Account[]
  mapping: Mapping
  skipped: SkippedRow[]
}

export type Reply<T> = { ok: true; value: T } | { ok: false; message: string }

/** Everything the window can ask of the main process. */
export interface Bridge {
  readTrialBalance(name: string, bytes: Uint8Array): Promise<Reply<Sheet[]>>
  readMapping(text: string): Promise<Reply<SavedMapping>>
  /** Both ask where to save. The value is the file name, or null if cancelled. */
  saveReport(input: ReportInput): Promise<Reply<string | null>>
  saveMapping(mapping: SavedMapping, source: string): Promise<Reply<string | null>>
}
