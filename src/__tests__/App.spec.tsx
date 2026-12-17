import { screen } from '@testing-library/react'
import { getConversations } from '@/api/conversations'
import ConversationsPage from '@/pages/index'
import { getUsers } from '@/api/users'
import { conversations, users } from '@/test/fixtures'
import { renderWithProviders } from '@/test/renderWithProviders'

jest.mock('@/api/conversations')
// The list holds the demo user switcher, which needs the router and the users.
jest.mock('next/router', () => ({ useRouter: () => ({ pathname: '/', push: jest.fn() }) }))
jest.mock('@/api/users')
beforeEach(() => jest.mocked(getUsers).mockResolvedValue(users))
jest.mocked(getConversations).mockResolvedValue(conversations)

describe('Conversations page', () => {
  it('renders the conversation list and invites the user to pick one', async () => {
    renderWithProviders(<ConversationsPage />)

    expect(screen.getByRole('heading', { level: 1, name: 'Messages' })).toBeInTheDocument()
    expect(screen.getByText('Sélectionnez une conversation')).toBeInTheDocument()
    expect(await screen.findAllByRole('link', { name: /Elodie|Jeremie|Patrick/ })).toHaveLength(3)
  })
})
