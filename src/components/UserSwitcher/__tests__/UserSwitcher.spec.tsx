import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { getConversations } from '@/api/conversations'
import { getUsers } from '@/api/users'
import { ConversationList } from '@/components/ConversationList/ConversationList'
import { conversations, users } from '@/test/fixtures'
import { renderWithProviders } from '@/test/renderWithProviders'

const router = { pathname: '/', push: jest.fn() }
jest.mock('next/router', () => ({ useRouter: () => router }))
jest.mock('@/api/conversations')
jest.mock('@/api/users')
const getConversationsMock = jest.mocked(getConversations)

beforeEach(() => {
  router.pathname = '/'
  jest.mocked(getUsers).mockResolvedValue(users)
  // Like the server: a user's conversations are those they take part in.
  getConversationsMock.mockImplementation(async (userId) =>
    conversations.filter((c) => c.senderId === userId || c.recipientId === userId),
  )
})

const switcher = () => screen.findByRole('combobox', { name: /Connecté en tant que/ })
const conversationNames = () =>
  within(screen.getByRole('navigation', { name: 'Conversations' }))
    .getAllByRole('link')
    .map((link) => link.textContent)

describe('UserSwitcher (demo)', () => {
  it('acts as the starter user by default, and lists every user alphabetically', async () => {
    renderWithProviders(<ConversationList />)

    const select = await switcher()
    expect(select).toHaveDisplayValue('Thibaut')
    expect(within(select).getAllByRole('option').map((o) => o.textContent)).toEqual([
      'Amandine',
      'Elodie',
      'Jeremie',
      'Patrick',
      'Thibaut',
    ])
    expect(getConversationsMock).toHaveBeenCalledWith(1, expect.any(AbortSignal))
  })

  it('shows the conversations of the chosen user, from their side', async () => {
    renderWithProviders(<ConversationList />)

    await userEvent.selectOptions(await switcher(), 'Elodie')

    // Elodie (4) only talks with Thibaut: she sees him as her correspondent.
    await waitFor(() => expect(conversationNames()).toEqual([expect.stringContaining('Thibaut')]))
    expect(getConversationsMock).toHaveBeenCalledWith(4, expect.any(AbortSignal))
    expect(localStorage.getItem('demo-logged-user-id')).toBe('4')
    expect(router.push).not.toHaveBeenCalled()
  })

  it('goes back to the list when switching from a conversation', async () => {
    router.pathname = '/conversations/[conversationId]'
    renderWithProviders(<ConversationList />)

    await userEvent.selectOptions(await switcher(), 'Jeremie')

    expect(router.push).toHaveBeenCalledWith('/')
  })

  it('remembers the chosen user across visits', async () => {
    localStorage.setItem('demo-logged-user-id', '4')

    renderWithProviders(<ConversationList />)

    expect(await switcher()).toHaveDisplayValue('Elodie')
    expect(getConversationsMock).toHaveBeenCalledWith(4, expect.any(AbortSignal))
  })

  it('forgets the choice when switching back to the default user', async () => {
    localStorage.setItem('demo-logged-user-id', '4')
    renderWithProviders(<ConversationList />)

    await userEvent.selectOptions(await switcher(), 'Thibaut')

    expect(localStorage.getItem('demo-logged-user-id')).toBeNull()
  })

  it('ignores a corrupted saved value', async () => {
    localStorage.setItem('demo-logged-user-id', 'not-a-number')

    renderWithProviders(<ConversationList />)

    expect(await switcher()).toHaveDisplayValue('Thibaut')
  })
})
