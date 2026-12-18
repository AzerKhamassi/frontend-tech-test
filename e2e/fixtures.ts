import { test as base, expect } from '@playwright/test'
import { API_URL } from '../playwright.config'

/** Every test starts from the seed data of src/server/db.json, and a fresh tab (no saved drafts). */
export const test = base.extend<{ resetApi: void }>({
  resetApi: [
    async ({ request }, use) => {
      const response = await request.post(`${API_URL}/__e2e/reset`)
      expect(response.ok()).toBe(true)
      await use()
    },
    { auto: true },
  ],
})

export { expect }
export { API_URL }
