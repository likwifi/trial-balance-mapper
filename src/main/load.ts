import ExcelJS from 'exceljs'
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
  let sheets: Sheet[]
  if (extension === 'csv' || extension === 'txt') sheets = [loadCsv(name, bytes)]
  else if (extension === 'xlsx' || extension === 'xlsm') sheets = await loadExcel(name, bytes)
  else throw new FileProblem(`${name} cannot be read. Please choose a CSV or Excel (.xlsx) file.`)

  sheets = sheets.filter((sheet) => sheet.rows.some((row) => row.some((cell) => cell !== null)))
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

async function loadExcel(name: string, bytes: Uint8Array): Promise<Sheet[]> {
  const book = new ExcelJS.Workbook()
  try {
    await book.xlsx.load(bytes.slice().buffer)
  } catch {
    throw new FileProblem(`${name} could not be opened. It may be damaged or password-protected.`)
  }
  return book.worksheets.map((sheet) => {
    const rows: Cell[][] = []
    sheet.eachRow((row, number) => {
      while (rows.length < number - 1) rows.push([])
      const cells: Cell[] = []
      row.eachCell((cell, column) => {
        while (cells.length < column - 1) cells.push(null)
        cells.push(readCell(cell))
      })
      rows.push(cells)
    })
    return { name: sheet.name, rows }
  })
}

function readCell(cell: ExcelJS.Cell): Cell {
  const value = cell.result ?? cell.value
  if (typeof value === 'number') return value
  return cell.text.trim() || null
}
