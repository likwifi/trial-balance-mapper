import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  workers: 3,
  timeout: 30_000,
  reporter: process.env.CI ? [['list'], ['github']] : 'list',
  forbidOnly: Boolean(process.env.CI),
})
