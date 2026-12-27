import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  workers: 3,
  timeout: 30_000,
  forbidOnly: Boolean(process.env.CI),
})
