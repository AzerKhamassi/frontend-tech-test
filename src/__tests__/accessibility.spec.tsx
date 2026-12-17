import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { configureAxe, toHaveNoViolations } from 'jest-axe'
import { getConversations } from '@/api/conversations'
import { ApiError } from '@/api/httpClient'
import { getMessages } from '@/api/messages'
import { getUsers } from '@/api/users'
import { ConversationView } from '@/components/ConversationView/ConversationView'
import { DraftConversationView } from '@/components/ConversationView/DraftConversationView'
import { ErrorState } from '@/components/ErrorState/ErrorState'
import { MessagingLayout } from '@/components/MessagingLayout/MessagingLayout'
import ConversationsPage from '@/pages/index'
import NotFoundPage from '@/pages/404'
import { conversations, messages, users } from '@/test/fixtures'
import { renderWithProviders } from '@/test/renderWithProviders'

/**
 * Automated WCAG checks with axe on every screen and state.
 * Colour contrast cannot be computed in jsdom: it was checked by hand
 * (see the colour tokens in globals.css).
 */
const axe = configureAxe({ rules: { 'color-contrast': { enabled: false } } })
expect.extend(toHaveNoViolations)

/** Runs axe inside act(): background updates (e.g. <Link> prefetching) settle during the check. */
async function checkA11y(container: Element) {
  let results: Awaited<ReturnType<typeof axe>> | undefined
  await act(async () => {
    results = await axe(container)
  })
  expect(results).toHaveNoViolations()
}

jest.mock('next/router', () => ({ useRouter: () => ({ push: jest.fn(), replace: jest.fn() }) }))
jest.mock('@/api/conversations')
jest.mock('@/api/messages')
jest.mock('@/api/users')

beforeEach(() => {
  jest.mocked(getConversations).mockResolvedValue(conversations)
  jest.mocked(getMessages).mockResolvedValue(messages)
  jest.mocked(getUsers).mockResolvedValue(users)
})

describe('Accessibility (axe)', () => {
  it('conversation list page', async () => {
    const { container } = renderWithProviders(<ConversationsPage />)
    await screen.findAllByRole('link', { name: /Jeremie|Patrick|Elodie/ })

    await checkA11y(container)
  })

  it('conversation list with a search that matches nothing', async () => {
    const { container } = renderWithProviders(<ConversationsPage />)
    await screen.findAllByRole('link', { name: /Jeremie|Patrick|Elodie/ })
    await userEvent.type(screen.getByRole('searchbox', { name: 'Rechercher une conversation' }), 'Zoé')

    await checkA11y(container)
  })

  it('conversation page with messages and composer', async () => {
    const { container } = renderWithProviders(
      <MessagingLayout list={null} activePane="detail" detail={<ConversationView conversationId={1} />} />,
    )
    await screen.findByText('Oui, venez à 19h !')

    await checkA11y(container)
  })

  it('new conversation draft', async () => {
    const { container } = renderWithProviders(
      <MessagingLayout list={null} activePane="detail" detail={<DraftConversationView recipientId={5} />} />,
    )
    await screen.findByText('Écrivez votre premier message à Amandine.')

    await checkA11y(container)
  })

  it('loading skeletons', async () => {
    jest.mocked(getConversations).mockReturnValue(new Promise(() => undefined))
    const { container } = renderWithProviders(<ConversationsPage />)

    await checkA11y(container)
  })

  it('new conversation dialog', async () => {
    const { container } = renderWithProviders(<ConversationsPage />)
    await userEvent.click(screen.getByRole('button', { name: 'Nouvelle conversation' }))
    await within(screen.getByRole('dialog')).findAllByRole('listitem')

    await checkA11y(container)
  })

  it('error state', async () => {
    const { container } = renderWithProviders(
      <main>
        <ErrorState error={new ApiError('http', 'Unavailable', 503)} onRetry={() => undefined} />
      </main>,
    )

    await checkA11y(container)
  })

  it('404 page', async () => {
    const { container } = renderWithProviders(<NotFoundPage />)

    await checkA11y(container)
  })
})
