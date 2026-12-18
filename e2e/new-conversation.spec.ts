import { API_URL, expect, test } from './fixtures'

const correspondentsOnServer = async (request: import('@playwright/test').APIRequestContext) => {
  const conversations: { senderId: number; senderNickname: string; recipientNickname: string }[] = await (
    await request.get(`${API_URL}/conversations/1`)
  ).json()
  return conversations.map((c) => (c.senderId === 1 ? c.recipientNickname : c.senderNickname))
}

test.describe('Starting a conversation', () => {
  test('creates nothing until the first message is sent', async ({ page, request }) => {
    await page.goto('/')

    await page.getByRole('button', { name: 'Nouvelle conversation' }).click()
    await page.getByRole('dialog').getByRole('button', { name: /Amandine/ }).click()

    await expect(page).toHaveURL('/conversations/new?with=5')
    await expect(page.getByText('Écrivez votre premier message à Amandine.')).toBeVisible()
    await page.goto('/')
    await expect(page.getByRole('link', { name: /Jeremie/ })).toBeVisible()
    await expect(page.getByRole('link', { name: /Amandine/ })).toHaveCount(0)
    expect(await correspondentsOnServer(request)).not.toContain('Amandine')
  })

  test('creates the conversation with its first message', async ({ page, request }) => {
    await page.goto('/conversations/new?with=5')
    const input = page.getByRole('textbox', { name: 'Message à Amandine' })

    await input.fill('Bonjour Amandine !')
    await input.press('Enter')

    await expect(page).toHaveURL(/\/conversations\/\d+$/)
    await expect(page.getByRole('log', { name: 'Messages avec Amandine' }).getByText('Bonjour Amandine !')).toBeVisible()
    await page.goto('/')
    await expect(page.getByRole('link', { name: /Amandine/ })).toBeVisible()
    expect(await correspondentsOnServer(request)).toContain('Amandine')
  })

  test('opens the existing conversation instead of a duplicate', async ({ page }) => {
    await page.goto('/')

    await page.getByRole('button', { name: 'Nouvelle conversation' }).click()
    await page.getByRole('dialog').getByRole('button', { name: /Elodie/ }).click()

    await expect(page).toHaveURL('/conversations/3')
  })
})
