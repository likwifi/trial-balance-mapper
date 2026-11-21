import Papa from 'papaparse'
import type { Cell } from '../core/money'

export interface Sheet {
  name: string
  /** Every row of the file, blank ones included, so index + 1 is the row number. */
  rows: Cell[][]
}

/** An error whose message is meant for the user. */
export class FileProblem extends Error {}

export async function loadFile(name: string, bytes: Uint8Array): Promise<Sheet[]> {
  const extension = name.toLowerCase().split('.').pop()
  if (extension !== 'csv' && extension !== 'txt') {
    throw new FileProblem(`${name} cannot be read. Please choose a CSV or Excel (.xlsx) file.`)
  }
  const sheets = [loadCsv(name, bytes)].filter((sheet) =>
    sheet.rows.some((row) => row.some((cell) => cell !== null)),
  )
  if (sheets.length === 0) throw new FileProblem(`${name} is empty.`)
  return sheets
}

function loadCsv(name: string, bytes: Uint8Array): Sheet {
  const text = decode(bytes)
  const { data } = Papa.parse<string[]>(text, { delimiter: detectDelimiter(text) })
  const rows = data.map((row) => row.map((cell) => cell.trim() || null))
  if (rows.at(-1)?.every((cell) => cell === null)) rows.pop()
  return { name, rows }
}

/** Older accounting programs still export the Windows encoding. */
function decode(bytes: Uint8Array): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    return new TextDecoder('windows-1252').decode(bytes)
  }
}

/** Semicolon and tab never appear inside an amount, so they win over a comma. */
function detectDelimiter(text: string): string {
  const lines = text.split(/\r?\n/).filter((line) => line.trim())
  for (const delimiter of [';', '\t']) {
    if (lines.filter((line) => line.includes(delimiter)).length * 2 > lines.length) return delimiter
  }
  return ','
}
