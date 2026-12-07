import ExcelJS from 'exceljs'
import { expect, test } from 'vitest'
import { loadFile } from '../src/main/load'

async function workbook(fill: (book: ExcelJS.Workbook) => void): Promise<Uint8Array> {
  const book = new ExcelJS.Workbook()
  fill(book)
  return new Uint8Array(await book.xlsx.writeBuffer())
}

test('reads numbers, text and formula results', async () => {
  const bytes = await workbook((book) => {
    const sheet = book.addWorksheet('TB')
    sheet.addRow(['Account', 'Balance'])
    sheet.addRow([1800, 1234.56])
    sheet.addRow([
      { richText: [{ text: '12' }, { text: '00' }] },
      { formula: 'B2*2', result: 2469.12 },
    ])
  })
  const [sheet] = await loadFile('tb.xlsx', bytes)
  expect(sheet).toEqual({
    name: 'TB',
    rows: [
      ['Account', 'Balance'],
      [1800, 1234.56],
      ['1200', 2469.12],
    ],
  })
})

test('keeps row numbers when the sheet has gaps', async () => {
  const bytes = await workbook((book) => {
    const sheet = book.addWorksheet('TB')
    sheet.getCell('B3').value = 'Bank'
  })
  const [sheet] = await loadFile('tb.xlsx', bytes)
  expect(sheet?.rows).toEqual([[], [], [null, 'Bank']])
})

test('lists every sheet that has content', async () => {
  const bytes = await workbook((book) => {
    book.addWorksheet('Notes').addRow(['x'])
    book.addWorksheet('Empty')
    book.addWorksheet('TB').addRow(['y'])
  })
  expect((await loadFile('tb.xlsx', bytes)).map((sheet) => sheet.name)).toEqual(['Notes', 'TB'])
})

test('says so when a file only pretends to be a workbook', async () => {
  const bytes = new TextEncoder().encode('not a workbook')
  await expect(loadFile('tb.xlsx', bytes)).rejects.toThrow('tb.xlsx could not be opened')
})

test('reads a formula whose result is zero', async () => {
  const bytes = await workbook((book) => {
    book.addWorksheet('TB').addRow(['x', { formula: '1-1', result: 0 }])
  })
  expect((await loadFile('tb.xlsx', bytes))[0]?.rows).toEqual([['x', 0]])
})
