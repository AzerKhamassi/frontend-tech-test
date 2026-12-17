import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createConversation, getConversations } from '@/api/conversations'
import { getUsers } from '@/api/users'
import { conversations, users } from '@/test/fixtures'
import { renderWithProviders } from '@/test/renderWithProviders'
import { NewConversationButton } from '../NewConversationButton'

const push = jest.fn()
jest.mock('next/router', () => ({ useRouter: () => ({ push }) }))
jest.mock('@/api/conversations')
jest.mock('@/api/users')
const createConversationMock = jest.mocked(createConversation)

beforeEach(() => {
  jest.mocked(getConversations).mockResolvedValue(conversations)
  jest.mocked(getUsers).mockResolvedValue(users)
})

const openDialog = async () => {
  renderWithProviders(<NewConversationButton />)
  await userEvent.click(screen.getByRole('button', { name: 'Nouvelle conversation' }))
  const dialog = screen.getByRole('dialog', { name: 'Nouvelle conversation' })
  await within(dialog).findAllByRole('listitem')
  return dialog
}

const userButtons = (dialog: HTMLElement) => within(dialog).getAllByRole('button', { name: /conversation$/ })

describe('NewConversationButton', () => {
  it('shows a skeleton while the users load', async () => {
    let releaseUsers!: () => void
    jest.mocked(getUsers).mockReturnValueOnce(
      new Promise((resolve) => {
        releaseUsers = () => resolve(users)
      }),
    )
    renderWithProviders(<NewConversationButton />)

    await userEvent.click(screen.getByRole('button', { name: 'Nouvelle conversation' }))

    const dialog = screen.getByRole('dialog', { name: 'Nouvelle conversation' })
    expect(within(dialog).getByRole('status')).toHaveTextContent('Chargement des utilisateurs…')
    // The placeholder rows are hidden from assistive technologies.
    expect(within(dialog).queryAllByRole('listitem')).toHaveLength(0)

    releaseUsers()

    // 5 users, minus the logged user.
    expect(await within(dialog).findAllByRole('listitem')).toHaveLength(4)
    expect(within(dialog).queryByRole('status')).not.toBeInTheDocument()
  })

  it('lists the other users alphabetically, never the logged user', async () => {
    const dialog = await openDialog()

    expect(userButtons(dialog).map((button) => button.textContent)).toEqual([
      'AAmandineDémarrer une conversation',
      'EElodieOuvrir la conversation',
      'JJeremieOuvrir la conversation',
      'PPatrickOuvrir la conversation',
    ])
    expect(within(dialog).queryByText('Thibaut')).not.toBeInTheDocument()
  })

  it('filters users with the search field', async () => {
    const dialog = await openDialog()

    await userEvent.type(within(dialog).getByRole('searchbox', { name: 'Rechercher un utilisateur' }), 'pat')

    expect(userButtons(dialog)).toHaveLength(1)
    expect(within(dialog).getByText('Patrick')).toBeInTheDocument()
  })

  it('opens the existing conversation instead of creating a duplicate', async () => {
    const dialog = await openDialog()

    await userEvent.click(within(dialog).getByRole('button', { name: /Elodie/ }))

    expect(createConversationMock).not.toHaveBeenCalled()
    expect(push).toHaveBeenCalledWith('/conversations/3')
    expect(dialog).not.toHaveAttribute('open')
  })

  it('opens a draft for a new user without creating anything', async () => {
    const dialog = await openDialog()

    await userEvent.click(within(dialog).getByRole('button', { name: /Amandine/ }))

    expect(push).toHaveBeenCalledWith('/conversations/new?with=5')
    expect(createConversationMock).not.toHaveBeenCalled()
    expect(dialog).not.toHaveAttribute('open')
  })

  it('closes with the close button', async () => {
    const dialog = await openDialog()

    await userEvent.click(within(dialog).getByRole('button', { name: 'Fermer' }))

    expect(dialog).not.toHaveAttribute('open')
  })
})
