import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { getConversations } from '@/api/conversations'
import { getMessages } from '@/api/messages'
import { ApiError } from '@/api/httpClient'
import { getUsers } from '@/api/users'
import { conversations, users } from '@/test/fixtures'
import { renderWithProviders } from '@/test/renderWithProviders'
import { ConversationList } from '../ConversationList'

jest.mock('@/api/conversations')
jest.mock('@/api/messages')
// The list holds the demo user switcher, which needs the router and the users.
jest.mock('next/router', () => ({ useRouter: () => ({ pathname: '/', push: jest.fn() }) }))
jest.mock('@/api/users')
beforeEach(() => jest.mocked(getUsers).mockResolvedValue(users))
const getConversationsMock = jest.mocked(getConversations)

describe('ConversationList', () => {
  it('shows a loading state, then the correspondents, most recent first', async () => {
    getConversationsMock.mockResolvedValue(conversations)

    renderWithProviders(<ConversationList />)

    expect(screen.getByRole('status')).toHaveTextContent('Chargement des conversations')
    const links = await screen.findAllByRole('link')
    // Elodie (conversation 3) wrote last; the logged user's own name is never shown.
    expect(links.map((link) => link.textContent)).toEqual([
      expect.stringContaining('Elodie'),
      expect.stringContaining('Jeremie'),
      expect.stringContaining('Patrick'),
    ])
    // (The demo user switcher shows it; the conversation list never does.)
    expect(within(screen.getByRole('navigation', { name: 'Conversations' })).queryByText('Thibaut')).not.toBeInTheDocument()
    expect(getConversationsMock).toHaveBeenCalledWith(1, expect.any(AbortSignal))
  })

  it('links to each conversation and marks the selected one', async () => {
    getConversationsMock.mockResolvedValue(conversations)

    renderWithProviders(<ConversationList selectedId={2} />)

    const patrick = await screen.findByRole('link', { name: /Patrick/ })
    expect(patrick).toHaveAttribute('href', '/conversations/2')
    expect(patrick).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: /Jeremie/ })).not.toHaveAttribute('aria-current')
  })

  it('shows the date of the last message', async () => {
    getConversationsMock.mockResolvedValue([conversations[0]])

    renderWithProviders(<ConversationList />)

    const link = await screen.findByRole('link', { name: /Jeremie/ })
    expect(within(link).getByText('07/07/2021')).toHaveAttribute('dateTime', '2021-07-07T06:04:09.000Z')
  })

  it('shows an empty state when there is no conversation', async () => {
    getConversationsMock.mockResolvedValue([])

    renderWithProviders(<ConversationList />)

    expect(await screen.findByText('Aucune conversation')).toBeInTheDocument()
  })

  it('shows a friendly error when the server is down, and retries on demand', async () => {
    getConversationsMock.mockRejectedValueOnce(new ApiError('http', 'Unavailable', 503))
    getConversationsMock.mockResolvedValueOnce(conversations)

    renderWithProviders(<ConversationList />)

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent("Ce n'est pas vous, c'est nous")

    await userEvent.click(within(alert).getByRole('button', { name: 'Réessayer' }))

    await waitFor(() => expect(screen.getAllByRole('link')).toHaveLength(3))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})

describe('ConversationList after a failed refresh', () => {
  it('keeps the conversations on screen and says they could not be refreshed', async () => {
    getConversationsMock.mockResolvedValueOnce(conversations)
    const { queryClient } = renderWithProviders(<ConversationList />)
    await screen.findAllByRole('link')

    getConversationsMock.mockRejectedValueOnce(new ApiError('http', 'Unavailable', 503))
    await act(() => queryClient.refetchQueries())

    expect(await screen.findByRole('status')).toHaveTextContent("Impossible d'actualiser pour le moment")
    expect(screen.getAllByRole('link')).toHaveLength(3)
  })
})

describe('Prefetching', () => {
  it('starts loading the messages when a conversation is hovered or focused', async () => {
    getConversationsMock.mockResolvedValue(conversations)
    const getMessagesMock = jest.mocked(getMessages).mockResolvedValue([])
    renderWithProviders(<ConversationList />)

    await userEvent.hover(await screen.findByRole('link', { name: /Jeremie/ }))
    expect(getMessagesMock).toHaveBeenCalledWith(1, expect.any(AbortSignal))

    // Already fresh: hovering again does not fetch twice.
    await userEvent.unhover(screen.getByRole('link', { name: /Jeremie/ }))
    await userEvent.hover(screen.getByRole('link', { name: /Jeremie/ }))
    expect(getMessagesMock).toHaveBeenCalledTimes(1)
  })
})

describe('Searching conversations', () => {
  const searchField = () => screen.getByRole('searchbox', { name: 'Rechercher une conversation' })
  const names = () => screen.queryAllByRole('link').map((link) => link.textContent)

  beforeEach(() => getConversationsMock.mockResolvedValue(conversations))

  it('filters by correspondent name, ignoring case and accents', async () => {
    renderWithProviders(<ConversationList />)
    await screen.findAllByRole('link')

    await userEvent.type(searchField(), 'ÉLO')

    expect(names()).toEqual([expect.stringContaining('Elodie')])
    expect(screen.getByRole('status')).toHaveTextContent('1 conversation trouvée')
  })

  it('says so when nothing matches', async () => {
    renderWithProviders(<ConversationList />)
    await screen.findAllByRole('link')

    await userEvent.type(searchField(), 'Zoé')

    expect(names()).toEqual([])
    expect(screen.getByRole('status')).toHaveTextContent('Aucune conversation avec « Zoé ».')
  })

  it('never matches the logged user, only the correspondent', async () => {
    renderWithProviders(<ConversationList />)
    await screen.findAllByRole('link')

    await userEvent.type(searchField(), 'Thibaut')

    expect(names()).toEqual([])
  })

  it('clears the search with Escape', async () => {
    renderWithProviders(<ConversationList />)
    await screen.findAllByRole('link')
    await userEvent.type(searchField(), 'pat')
    expect(names()).toHaveLength(1)

    await userEvent.keyboard('{Escape}')

    expect(searchField()).toHaveValue('')
    expect(names()).toHaveLength(3)
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('has no search field when there is no conversation', async () => {
    getConversationsMock.mockResolvedValue([])
    renderWithProviders(<ConversationList />)

    expect(await screen.findByText('Aucune conversation')).toBeInTheDocument()
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()
  })
})

describe('Relative dates', () => {
  afterEach(() => jest.useRealTimers())

  it('shows recent activity relative to now, and keeps it up to date', async () => {
    jest.useFakeTimers({ now: new Date('2021-07-07T12:00:00Z'), advanceTimers: true })
    const twoMinutesAgo = new Date('2021-07-07T11:58:00Z').getTime() / 1000
    getConversationsMock.mockResolvedValue([{ ...conversations[0], lastMessageTimestamp: twoMinutesAgo }])
    renderWithProviders(<ConversationList />)

    const link = await screen.findByRole('link', { name: /Jeremie/ })
    expect(link).toHaveTextContent('il y a 2 min')
    // The full date stays available on hover and for assistive technologies.
    expect(within(link).getByText('il y a 2 min')).toHaveAttribute('dateTime', '2021-07-07T11:58:00.000Z')

    act(() => jest.advanceTimersByTime(60_000))

    expect(link).toHaveTextContent('il y a 3 min')
  })
})
