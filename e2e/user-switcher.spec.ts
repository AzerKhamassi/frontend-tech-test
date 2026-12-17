import { expect, test } from './fixtures'

const switchUser = async (page: import('@playwright/test').Page, nickname: string) => {
  await page.getByRole('combobox', { name: /Connecté en tant que/ }).selectOption({ label: nickname })
  await expect(page).toHaveURL('/')
}

test.describe('Demo user switcher', () => {
  test('two users talk to each other', async ({ page }) => {
    // Thibaut writes to Jeremie.
    await page.goto('/conversations/1')
    await page.getByRole('textbox', { name: 'Message à Jeremie' }).fill('Vous êtes là, Jeremie ?')
    await page.getByRole('textbox', { name: 'Message à Jeremie' }).press('Enter')
    await expect(page.getByText('Vous êtes là, Jeremie ?')).toBeVisible()
    await page.goto('/')

    // Jeremie reads it and answers.
    await switchUser(page, 'Jeremie')
    await page.getByRole('link', { name: /Thibaut/ }).click()
    const jeremieView = page.getByRole('log', { name: 'Messages avec Thibaut' })
    await expect(jeremieView.getByText('Vous êtes là, Jeremie ?')).toBeVisible()
    await page.getByRole('textbox', { name: 'Message à Thibaut' }).fill('Oui, je suis là !')
    await page.getByRole('textbox', { name: 'Message à Thibaut' }).press('Enter')
    await expect(jeremieView.getByText('Oui, je suis là !')).toBeVisible()

    // Back as Thibaut, from the list (on mobile a conversation hides it): the answer is there.
    await page.goto('/')
    await switchUser(page, 'Thibaut')
    await page.getByRole('link', { name: /Jeremie/ }).click()
    await expect(page.getByRole('log', { name: 'Messages avec Jeremie' }).getByText('Oui, je suis là !')).toBeVisible()
  })

  test('remembers the chosen user after a reload', async ({ page }) => {
    await page.goto('/')
    await switchUser(page, 'Elodie')

    await page.reload()

    await expect(page.getByRole('combobox', { name: /Connecté en tant que/ })).toHaveValue('4')
    await expect(page.getByRole('navigation', { name: 'Conversations' }).getByRole('link')).toHaveCount(1)
    await expect(page.getByRole('link', { name: /Thibaut/ })).toBeVisible()
  })
})
