import { expect, test } from 'vitest'
import { loadFile } from '../src/main/load'

const utf8 = (text: string) => new TextEncoder().encode(text)

test('reads a semicolon-separated file', async () => {
  const [sheet] = await loadFile('tb.csv', utf8('Konto;Name;Saldo\n1800;Bank;1.234,56\n'))
  expect(sheet?.rows).toEqual([
    ['Konto', 'Name', 'Saldo'],
    ['1800', 'Bank', '1.234,56'],
  ])
})

test('finds the delimiter although amounts contain commas', async () => {
  const [sheet] = await loadFile('tb.csv', utf8('Trial balance\n\n1;a;1,5\n2;b;2,5\n3;c;3,5\n'))
  expect(sheet?.rows[2]).toEqual(['1', 'a', '1,5'])
})

test('keeps leading zeros and quoted delimiters', async () => {
  const [sheet] = await loadFile('tb.csv', utf8('0200,"Land, buildings",10.00\n'))
  expect(sheet?.rows).toEqual([['0200', 'Land, buildings', '10.00']])
})

test('reads umlauts in old Windows files and in UTF-8 files with a marker', async () => {
  const windows = Uint8Array.from([0x42, 0xfc, 0x72, 0x6f, 0x3b, 0x31]) // Büro;1
  expect((await loadFile('a.csv', windows))[0]?.rows).toEqual([['Büro', '1']])
  expect((await loadFile('b.csv', utf8('\ufeffBüro;1')))[0]?.rows).toEqual([['Büro', '1']])
})

test('keeps blank lines so that row numbers match the file', async () => {
  const [sheet] = await loadFile('tb.csv', utf8('a;b\n\nc;d\n'))
  expect(sheet?.rows).toEqual([['a', 'b'], [null], ['c', 'd']])
})

test('explains what is wrong with an unusable file', async () => {
  await expect(loadFile('tb.pdf', utf8('x'))).rejects.toThrow('CSV or Excel (.xlsx)')
  await expect(loadFile('tb.csv', utf8(' \n'))).rejects.toThrow('empty')
})
