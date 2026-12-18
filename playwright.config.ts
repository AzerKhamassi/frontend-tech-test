import { defineConfig, devices } from '@playwright/test'

/**
 * End-to-end tests: the production build against the mock API, in a real browser.
 * Own ports and build folder, so they can run next to `npm run dev` without
 * disturbing it. The API keeps its data in memory and is reset before each test.
 */
const WEB_PORT = 3100
const API_PORT = 3105
export const API_URL = `http://localhost:${API_PORT}`

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  // One shared mock API, reset before each test: tests run one at a time.
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    locale: 'fr-FR',
    timezoneId: 'Europe/Paris',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    // Tests tagged @mobile check the one-pane mobile layout only.
    { name: 'desktop', use: { ...devices['Desktop Chrome'] }, grepInvert: /@mobile/ },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: [
    {
      command: `node src/server/server.js --e2e --port ${API_PORT}`,
      url: `${API_URL}/users`,
      reuseExistingServer: !process.env.CI,
    },
    {
      command: `npm run build && npm run start -- --port ${WEB_PORT}`,
      url: `http://localhost:${WEB_PORT}`,
      env: { NEXT_DIST_DIR: '.next-e2e', NEXT_PUBLIC_API_URL: API_URL, NEXT_TELEMETRY_DISABLED: '1' },
      reuseExistingServer: !process.env.CI,
      timeout: 240_000,
    },
  ],
})
