import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  test as base,
  type ElectronApplication,
  _electron as electron,
  type Page,
} from '@playwright/test'

export const sample = (name: string) => join(import.meta.dirname, '../samples', name)

interface Fixtures {
  folder: string
  app: ElectronApplication
  page: Page
}

/** Every test gets its own program with its own profile, and an empty folder. */
export const test = base.extend<Fixtures>({
  // biome-ignore lint/correctness/noEmptyPattern: Playwright requires the pattern
  folder: async ({}, use) => {
    const folder = await mkdtemp(join(tmpdir(), 'mapper-e2e-'))
    await use(folder)
    await rm(folder, { recursive: true, force: true, maxRetries: 5 })
  },
  app: async ({ folder }, use) => {
    // PROGRAM points to a packaged program. Without it, the last build is tested.
    const program = process.env.PROGRAM
    const profile = `--user-data-dir=${join(folder, 'profile')}`
    const app = await electron.launch(
      program ? { executablePath: program, args: [profile] } : { args: ['.', profile] },
    )
    await use(app)
    await answerCloseQuestion(app, 'close')
    await app.close()
  },
  page: async ({ app }, use) => use(await app.firstWindow()),
})

/** The save dialog belongs to the operating system, so it is answered here. */
export async function saveTo(app: ElectronApplication, path: string): Promise<void> {
  await app.evaluate(({ dialog }, filePath) => {
    dialog.showSaveDialog = async () => ({ canceled: false, filePath })
  }, path)
}

export async function answerCloseQuestion(
  app: ElectronApplication,
  answer: 'close' | 'cancel',
): Promise<void> {
  await app.evaluate(
    ({ dialog }, choice) => {
      const state = globalThis as { questions?: number }
      dialog.showMessageBoxSync = () => {
        state.questions = (state.questions ?? 0) + 1
        return choice
      }
    },
    answer === 'close' ? 0 : 1,
  )
}

export async function openSample(page: Page, name: string): Promise<void> {
  await page.getByLabel('Choose file…').setInputFiles(sample(name))
  await page.getByRole('button', { name: 'Continue' }).click()
}
