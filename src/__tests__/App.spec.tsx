import { screen } from '@testing-library/react'
import { getConversations } from '@/api/conversations'
import ConversationsPage from '@/pages/index'
import { conversations } from '@/test/fixtures'
import { renderWithProviders } from '@/test/renderWithProviders'

jest.mock('@/api/conversations')
jest.mocked(getConversations).mockResolvedValue(conversations)

describe('Conversations page', () => {
  it('renders the conversation list and invites the user to pick one', async () => {
    renderWithProviders(<ConversationsPage />)

    expect(screen.getByRole('heading', { level: 1, name: 'Messages' })).toBeInTheDocument()
    expect(screen.getByText('Sélectionnez une conversation')).toBeInTheDocument()
    expect(await screen.findAllByRole('link', { name: /Elodie|Jeremie|Patrick/ })).toHaveLength(3)
  })
})
