import AxeBuilder from '@axe-core/playwright'
import { expect, test } from './fixtures'

/** axe in a real browser: unlike jsdom it computes colour contrast. */
test.describe('Accessibility', () => {
  for (const path of ['/', '/conversations/1', '/conversations/new?with=5', '/conversations/999']) {
    test(`no violation on ${path}`, async ({ page }) => {
      await page.goto(path)
      await expect(page.getByRole('heading').first()).toBeVisible()
      // Wait for data (not skeletons) before checking.
      await expect(page.getByRole('status').filter({ hasText: 'Chargement' })).toHaveCount(0)

      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()

      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
    })
  }
})
