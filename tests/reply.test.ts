import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { FileProblem } from '../src/main/problem'
import { replaceFile } from '../src/main/replaceFile'
import { toReply } from '../src/main/reply'

let folder: string
beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), 'mapper-'))
})
afterEach(() => rm(folder, { recursive: true, force: true }))

test('passes a result on', async () => {
  expect(await toReply(async () => 5)).toEqual({ ok: true, value: 5 })
})

test('turns a file problem into its message', async () => {
  const reply = await toReply(async () => {
    throw new FileProblem('tb.csv is empty.')
  })
  expect(reply).toEqual({ ok: false, message: 'tb.csv is empty.' })
})

test('explains a file that is open in another program', async () => {
  const reply = await toReply(async () => {
    throw Object.assign(new Error('EBUSY: resource busy'), { code: 'EBUSY' })
  })
  expect(reply).toMatchObject({ ok: false, message: expect.stringContaining('open in Excel') })
})

test('replaces a file and leaves nothing else behind', async () => {
  const path = join(folder, 'report.xlsx')
  await writeFile(path, 'old')
  await replaceFile(path, 'new')
  expect(await readFile(path, 'utf8')).toBe('new')
  expect(await readdir(folder)).toEqual(['report.xlsx'])
})

test('cleans up when a file cannot be replaced', async () => {
  await expect(replaceFile(join(folder, 'missing', 'report.xlsx'), 'new')).rejects.toThrow()
  expect(await readdir(folder)).toEqual([])
})
