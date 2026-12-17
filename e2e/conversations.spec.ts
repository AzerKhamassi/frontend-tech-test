import { expect, test } from './fixtures'

test.describe('Reading and sending messages', () => {
  test('opens a conversation from the list', async ({ page }) => {
    await page.goto('/')

    await page.getByRole('link', { name: /Jeremie/ }).click()

    await expect(page).toHaveURL('/conversations/1')
    await expect(page.getByRole('heading', { name: 'Jeremie' })).toBeFocused()
    const history = page.getByRole('log', { name: 'Messages avec Jeremie' })
    await expect(history.getByText("Bonjour c'est le troisième message de la première conversation")).toBeVisible()
  })

  test('sends a message that the server keeps', async ({ page }) => {
    await page.goto('/conversations/2')
    const input = page.getByRole('textbox', { name: 'Message à Patrick' })

    await input.fill('Toujours disponible ?')
    await input.press('Enter')

    const history = page.getByRole('log', { name: 'Messages avec Patrick' })
    await expect(history.getByText('Toujours disponible ?')).toBeVisible()
    await expect(input).toHaveValue('')
    await expect(history.getByText("À l'instant")).toBeVisible()

    await page.reload()
    await expect(page.getByRole('log', { name: 'Messages avec Patrick' }).getByText('Toujours disponible ?')).toBeVisible()
  })

  test('gives the text back when the server refuses the message', async ({ page }) => {
    await page.route('**/messages/*', (route) =>
      route.request().method() === 'POST' ? route.fulfill({ status: 503 }) : route.fallback(),
    )
    await page.goto('/conversations/1')
    const input = page.getByRole('textbox', { name: 'Message à Jeremie' })

    await input.fill('Ce message échouera')
    await input.press('Enter')

    // (Next.js has its own route announcer with the "alert" role: look for the text.)
    await expect(page.getByText("Votre message n'a pas pu être envoyé")).toBeVisible()
    await expect(input).toHaveValue('Ce message échouera')
  })

  test('keeps an unsent message when switching conversations', async ({ page }) => {
    await page.goto('/conversations/1')
    await page.getByRole('textbox', { name: 'Message à Jeremie' }).fill('Brouillon pour Jeremie')

    await page.goto('/conversations/2')
    await expect(page.getByRole('textbox', { name: 'Message à Patrick' })).toHaveValue('')
    await page.goto('/conversations/1')

    await expect(page.getByRole('textbox', { name: 'Message à Jeremie' })).toHaveValue('Brouillon pour Jeremie')
  })
})

test.describe('Conversation list', () => {
  test('searches conversations by name, ignoring accents', async ({ page }) => {
    await page.goto('/')
    const conversations = page.getByRole('navigation', { name: 'Conversations' }).getByRole('link')
    await expect(conversations).toHaveCount(3)

    await page.getByRole('searchbox', { name: 'Rechercher une conversation' }).fill('élo')

    await expect(conversations).toHaveCount(1)
    await expect(conversations).toContainText('Elodie')
  })

  test('recovers when the server fails, with a retry', async ({ page }) => {
    let serverDown = true
    await page.route('**/conversations/*', (route) => (serverDown ? route.fulfill({ status: 503 }) : route.fallback()))
    await page.goto('/')

    // After the automatic retries, the user is told and can try again.
    await expect(page.getByText("Ce n'est pas vous, c'est nous")).toBeVisible({ timeout: 15_000 })
    serverDown = false
    await page.getByRole('button', { name: 'Réessayer' }).click()

    await expect(page.getByRole('link', { name: /Jeremie/ })).toBeVisible()
  })

  test('shows a "not found" page for an unknown conversation', async ({ page }) => {
    await page.goto('/conversations/999')

    await expect(page.getByRole('heading', { name: 'Conversation introuvable' })).toBeVisible()
  })
})

test.describe('Mobile navigation', () => {
  // Runs in the mobile project only (see the @mobile tag in playwright.config.ts).
  test('shows one screen at a time, with a way back @mobile', async ({ page }) => {
    await page.goto('/')

    await page.getByRole('link', { name: /Patrick/ }).click()
    await expect(page.getByRole('navigation', { name: 'Conversations' })).toBeHidden()
    await page.getByRole('link', { name: 'Retour aux conversations', exact: true }).click()

    await expect(page).toHaveURL('/')
    await expect(page.getByRole('navigation', { name: 'Conversations' })).toBeVisible()
  })
})
