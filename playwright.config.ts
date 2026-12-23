import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  timeout: 120_000,
  workers: 1,
  use: { baseURL: 'http://localhost:5283', locale: 'fr-FR', viewport: { width: 1280, height: 800 }, trace: 'retain-on-failure' },
  webServer: { command: 'npx vite --port 5283 --strictPort', url: 'http://localhost:5283', reuseExistingServer: true },
})
