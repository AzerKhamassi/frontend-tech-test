import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createConversation, getConversations } from '@/api/conversations'
import { ApiError } from '@/api/httpClient'
import { getUsers } from '@/api/users'
import { conversations, users } from '@/test/fixtures'
import { renderWithProviders } from '@/test/renderWithProviders'
import { ConversationList } from '@/components/ConversationList/ConversationList'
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

  it('creates a conversation with a new user and opens it', async () => {
    createConversationMock.mockResolvedValue({
      id: 7,
      senderId: 1,
      senderNickname: 'Thibaut',
      recipientId: 5,
      recipientNickname: 'Amandine',
      lastMessageTimestamp: 1700000000,
    })
    const dialog = await openDialog()

    await userEvent.click(within(dialog).getByRole('button', { name: /Amandine/ }))

    expect(createConversationMock).toHaveBeenCalledWith({ id: 1, nickname: 'Thibaut' }, { id: 5, nickname: 'Amandine' })
    await waitFor(() => expect(push).toHaveBeenCalledWith('/conversations/7'))
    expect(dialog).not.toHaveAttribute('open')
  })

  it('stays open and says so when the creation fails', async () => {
    createConversationMock.mockRejectedValue(new ApiError('http', 'Unavailable', 503))
    const dialog = await openDialog()

    await userEvent.click(within(dialog).getByRole('button', { name: /Amandine/ }))

    expect(await within(dialog).findByRole('alert')).toHaveTextContent("La conversation n'a pas pu être créée")
    expect(dialog).toHaveAttribute('open')
    expect(push).not.toHaveBeenCalled()
  })

  it('closes with the close button', async () => {
    const dialog = await openDialog()

    await userEvent.click(within(dialog).getByRole('button', { name: 'Fermer' }))

    expect(dialog).not.toHaveAttribute('open')
  })
})

describe('A conversation the server does not return yet', () => {
  it('stays visible after a refetch and is never created twice', async () => {
    const amandine = {
      id: 7,
      senderId: 1,
      senderNickname: 'Thibaut',
      recipientId: 5,
      recipientNickname: 'Amandine',
      lastMessageTimestamp: 1700000000,
    }
    createConversationMock.mockResolvedValue(amandine)
    // The server keeps answering without the new conversation (lagging replica, stale cache…).
    // The list holds the "+ Nouvelle" button.
    const { queryClient } = renderWithProviders(<ConversationList />)
    const dialog = screen.getByRole('dialog', { hidden: true })
    await userEvent.click(screen.getByRole('button', { name: 'Nouvelle conversation' }))
    await userEvent.click(await within(dialog).findByRole('button', { name: /Amandine/ }))
    await waitFor(() => expect(push).toHaveBeenCalledWith('/conversations/7'))

    await act(() => queryClient.refetchQueries({ queryKey: ['conversations', 1] }))

    expect(screen.getByRole('link', { name: /Amandine/ })).toHaveAttribute('href', '/conversations/7')
    await userEvent.click(screen.getByRole('button', { name: 'Nouvelle conversation' }))
    expect(await within(dialog).findByRole('button', { name: /Amandine/ })).toHaveTextContent('Ouvrir la conversation')
    expect(createConversationMock).toHaveBeenCalledTimes(1)
  })
})
