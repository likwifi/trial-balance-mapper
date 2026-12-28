import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { expect } from '@playwright/test'
import ExcelJS from 'exceljs'
import { answerCloseQuestion, openSample, sample, saveTo, test } from './app'

test('from a German trial balance to finished statements in Excel', async ({
  app,
  page,
  folder,
}) => {
  await page.getByLabel('Choose file…').setInputFiles(sample('susa_2025.csv'))
  await expect(page.getByText('41 accounts. Debits and credits are equal.')).toBeVisible()
  await page.getByRole('button', { name: 'Continue' }).click()

  await page.getByRole('button', { name: 'Accept 40 suggestions' }).click()
  const checks = page.getByRole('region', { name: 'Checks' })
  await expect(checks).toContainText('1 account has no line yet (1,250.00 Dr).')

  await page.getByRole('checkbox', { name: 'Select 8100' }).check()
  await page.getByRole('button', { name: 'Assign to II. Forderungen' }).click()
  await expect(checks).toContainText('The balance sheet balances and every account has a line.')

  const path = join(folder, 'statements.xlsx')
  await saveTo(app, path)
  await page.getByRole('button', { name: 'Export to Excel…' }).click()
  await expect(page.getByText('Saved statements.xlsx.')).toBeVisible()
  const book = new ExcelJS.Workbook()
  await book.xlsx.readFile(path)
  expect(book.getWorksheet('Accounts')?.rowCount).toBe(42)

  const mapping = join(folder, 'mapping.json')
  await saveTo(app, mapping)
  await page.getByRole('button', { name: 'Save mapping…' }).click()
  await expect(page.getByText('Saved mapping.json.')).toBeVisible()
  expect(JSON.parse(await readFile(mapping, 'utf8')).accounts).toHaveLength(41)
})

test('dragging one selected account takes the others along, and undo brings them back', async ({
  page,
}) => {
  await openSample(page, 'trial_balance.xlsx')
  await page.getByLabel('Layout').selectOption('general')
  await page.getByRole('checkbox', { name: 'Select 1000' }).click()
  await page.getByRole('checkbox', { name: 'Select 1300' }).click({ modifiers: ['Shift'] })
  await expect(page.getByText('4 selected')).toBeVisible()

  const from = await page.getByText('Accounts receivable').boundingBox()
  const to = await page.getByRole('button', { name: 'Inventories', exact: true }).boundingBox()
  if (!from || !to) throw new Error('Nothing to drag')
  await page.mouse.move(from.x + 5, from.y + 5)
  await page.mouse.down()
  await page.mouse.move(from.x + 40, from.y + 40, { steps: 5 })
  await page.mouse.move(to.x + 30, to.y + 8, { steps: 10 })
  await expect(page.getByText('1100 Accounts receivable and 3 more')).toBeVisible()
  await page.mouse.up()

  await expect(page.getByRole('button', { name: 'To assign (20)' })).toBeVisible()
  await page.keyboard.press('ControlOrMeta+z')
  await expect(page.getByRole('button', { name: 'To assign (24)' })).toBeVisible()
})

test('the mapping of last year does most of the work', async ({ page }) => {
  await openSample(page, 'susa_2025.csv')
  await page.getByLabel('Load mapping…').setInputFiles(sample('susa_2024_mapping.json'))
  await expect(page.getByRole('status').first()).toContainText('39 accounts assigned.')

  // An account that changed its name is never assigned without asking.
  await expect(page.getByText('Was called “Lkw”.')).toBeVisible()
  await page.getByRole('button', { name: 'Assign 0520 Pkw to II. Sachanlagen' }).click()
  await expect(page.getByRole('button', { name: 'To assign (1)' })).toBeVisible()
})

test('unusable files are explained', async ({ page, folder }) => {
  const path = join(folder, 'broken.xlsx')
  await writeFile(path, 'not a workbook')
  await page.getByLabel('Choose file…').setInputFiles(path)
  await expect(page.getByRole('alert')).toContainText('broken.xlsx could not be opened')
})

test('closing the window asks before unsaved work is lost', async ({ app, page }) => {
  const close = () => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]?.close())
  const questions = () => app.evaluate(() => (globalThis as { questions?: number }).questions ?? 0)
  await openSample(page, 'susa_2025.csv')
  await page.getByRole('button', { name: /^Accept/ }).click()
  await answerCloseQuestion(app, 'cancel')
  await close()
  await expect.poll(questions).toBe(1)
  await expect(page.getByRole('button', { name: 'To assign (1)' })).toBeVisible()
})

test('the window can reach nothing but the four file functions', async ({ page }) => {
  const reach = await page.evaluate(() => ({
    node: 'require' in window || 'process' in window,
    bridge: Object.keys(window.bridge).sort(),
  }))
  expect(reach).toEqual({
    node: false,
    bridge: ['readMapping', 'readTrialBalance', 'saveMapping', 'saveReport'],
  })
})

test('everything fits into the smallest window', async ({ app, page }) => {
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]?.setSize(960, 600))
  await openSample(page, 'susa_2025.csv')
  await page.getByRole('button', { name: /^Accept/ }).click()
  await page.getByRole('checkbox', { name: 'Select 8100' }).check()
  await page.getByRole('button', { name: /^II. Sachanlagen/ }).click()

  const close = await page.getByRole('button', { name: 'Close' }).boundingBox()
  expect((close?.x ?? 999) + (close?.width ?? 0)).toBeLessThanOrEqual(960)
  // Squeezed text would become a tall column of single letters.
  const name = await page.getByText('Technische Anlagen und Maschinen').boundingBox()
  expect(name?.height).toBeLessThan(50)
})
