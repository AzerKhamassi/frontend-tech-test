import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { getConversations } from '@/api/conversations'
import { ApiError } from '@/api/httpClient'
import { getMessages, sendMessage } from '@/api/messages'
import { MAX_MESSAGE_LENGTH } from '@/domain/message'
import { setLoggedUserId } from '@/lib/loggedUser'
import { conversations, messages } from '@/test/fixtures'
import { renderWithProviders } from '@/test/renderWithProviders'
import type { Message } from '@/types/message'
import { ConversationView } from '../ConversationView'

jest.mock('@/api/conversations')
jest.mock('@/api/messages')
const getConversationsMock = jest.mocked(getConversations)
const getMessagesMock = jest.mocked(getMessages)
const sendMessageMock = jest.mocked(sendMessage)

/** A promise the test resolves or rejects when it wants. */
function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (error: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

const input = () => screen.getByRole('textbox', { name: 'Message à Jeremie' })
const sendButton = () => screen.getByRole('button', { name: 'Envoyer le message' })
const log = () => screen.getByRole('log', { name: 'Messages avec Jeremie' })

beforeEach(() => {
  getConversationsMock.mockResolvedValue(conversations)
  getMessagesMock.mockResolvedValue(messages)
})

describe('ConversationView', () => {
  it('shows the correspondent and the messages, oldest first', async () => {
    renderWithProviders(<ConversationView conversationId={1} />)

    expect(await screen.findByRole('heading', { name: 'Jeremie' })).toBeInTheDocument()
    const items = await within(log()).findAllByRole('listitem')
    const bodies = items.map((item) => item.querySelector('p')?.textContent).filter(Boolean)
    expect(bodies).toEqual([
      'Vous : Bonjour, il est toujours disponible ?',
      'Vous : Je peux passer ce soir.',
      'Jeremie : Oui, venez à 19h !',
    ])
    expect(screen.getByText('7 juillet 2021')).toBeInTheDocument()
  })

  it('tells my messages apart from the correspondent ones', async () => {
    renderWithProviders(<ConversationView conversationId={1} />)

    const mine = (await screen.findByText('Je peux passer ce soir.')).closest('li')
    const theirs = screen.getByText('Oui, venez à 19h !').closest('li')
    expect(mine).toHaveAttribute('data-author', 'me')
    expect(theirs).toHaveAttribute('data-author', 'them')
  })

  it('shows the other participant when the logged user is the recipient', async () => {
    getMessagesMock.mockResolvedValue([])

    renderWithProviders(<ConversationView conversationId={3} />)

    expect(await screen.findByRole('heading', { name: 'Elodie' })).toBeInTheDocument()
    expect(await screen.findByText("Aucun message pour l'instant")).toBeInTheDocument()
  })

  it('treats a conversation of somebody else as not found', async () => {
    renderWithProviders(<ConversationView conversationId={99} />)

    expect(await screen.findByText('Conversation introuvable')).toBeInTheDocument()
    expect(getMessagesMock).not.toHaveBeenCalled()
  })

  it('shows an error with a retry when the messages cannot be loaded', async () => {
    getMessagesMock.mockRejectedValueOnce(new ApiError('http', 'Unavailable', 503))

    renderWithProviders(<ConversationView conversationId={1} />)

    const alert = await screen.findByRole('alert')
    await userEvent.click(within(alert).getByRole('button', { name: 'Réessayer' }))

    expect(await screen.findByText('Oui, venez à 19h !')).toBeInTheDocument()
  })
})

describe('Sending a message', () => {
  it('shows the message at once, then confirms it', async () => {
    const request = deferred<Message>()
    sendMessageMock.mockReturnValue(request.promise)
    renderWithProviders(<ConversationView conversationId={1} />)
    await screen.findByText('Oui, venez à 19h !')

    await userEvent.type(input(), '  À ce soir !  {Enter}')

    // Trimmed, sent with the right author, shown before the server answers.
    expect(sendMessageMock).toHaveBeenCalledWith({ conversationId: 1, authorId: 1, body: 'À ce soir !' })
    expect(input()).toHaveValue('')
    const pending = screen.getByText('À ce soir !').closest('li')
    expect(pending).toHaveAttribute('data-pending', 'true')
    expect(within(pending!).getByText('Envoi…')).toBeInTheDocument()

    const confirmed = { id: 10, conversationId: 1, authorId: 1, body: 'À ce soir !', timestamp: 1625650000 }
    getMessagesMock.mockResolvedValue([...messages, confirmed])
    request.resolve(confirmed)

    await waitFor(() => expect(screen.getByText('À ce soir !').closest('li')).not.toHaveAttribute('data-pending'))
    expect(screen.getAllByText('À ce soir !')).toHaveLength(1)
  })

  it('sends quick successive messages one after another, in the order they were written', async () => {
    const first = deferred<Message>()
    sendMessageMock.mockReturnValueOnce(first.promise)
    sendMessageMock.mockResolvedValueOnce({ id: 11, conversationId: 1, authorId: 1, body: 'Deux', timestamp: 1625650001 })
    renderWithProviders(<ConversationView conversationId={1} />)
    await screen.findByText('Oui, venez à 19h !')

    await userEvent.type(input(), 'Un{Enter}')
    await userEvent.type(input(), 'Deux{Enter}')

    // Both show at once, but the second request waits for the first.
    expect(screen.getByText('Un')).toBeInTheDocument()
    expect(screen.getByText('Deux')).toBeInTheDocument()
    expect(sendMessageMock).toHaveBeenCalledTimes(1)

    first.resolve({ id: 10, conversationId: 1, authorId: 1, body: 'Un', timestamp: 1625650000 })

    await waitFor(() => expect(sendMessageMock).toHaveBeenCalledTimes(2))
    expect(sendMessageMock).toHaveBeenLastCalledWith({ conversationId: 1, authorId: 1, body: 'Deux' })
  })

  it('removes the message and gives the text back when sending fails', async () => {
    sendMessageMock.mockRejectedValue(new ApiError('http', 'Unavailable', 503))
    renderWithProviders(<ConversationView conversationId={1} />)
    await screen.findByText('Oui, venez à 19h !')

    await userEvent.type(input(), 'Message perdu ?{Enter}')

    expect(await screen.findByRole('alert')).toHaveTextContent("Votre message n'a pas pu être envoyé")
    expect(input()).toHaveValue('Message perdu ?')
    expect(within(log()).queryByText('Message perdu ?')).not.toBeInTheDocument()
  })

  it('does not send an empty message', async () => {
    renderWithProviders(<ConversationView conversationId={1} />)
    await screen.findByText('Oui, venez à 19h !')

    expect(sendButton()).toBeDisabled()
    await userEvent.type(input(), '   {Enter}')

    expect(sendButton()).toBeDisabled()
    expect(sendMessageMock).not.toHaveBeenCalled()
  })

  it('adds a new line with Shift+Enter instead of sending', async () => {
    renderWithProviders(<ConversationView conversationId={1} />)
    await screen.findByText('Oui, venez à 19h !')

    await userEvent.type(input(), 'Ligne 1{Shift>}{Enter}{/Shift}Ligne 2')

    expect(input()).toHaveValue('Ligne 1\nLigne 2')
    expect(sendMessageMock).not.toHaveBeenCalled()
  })

  it('refuses a message over the length limit and says why', async () => {
    renderWithProviders(<ConversationView conversationId={1} />)
    await screen.findByText('Oui, venez à 19h !')

    await userEvent.click(input())
    await userEvent.paste('a'.repeat(MAX_MESSAGE_LENGTH + 1))

    expect(input()).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByText(`${MAX_MESSAGE_LENGTH + 1} / ${MAX_MESSAGE_LENGTH} caractères`)).toBeInTheDocument()
    expect(sendButton()).toBeDisabled()
  })

  it('never interprets a message as HTML', async () => {
    getMessagesMock.mockResolvedValue([{ ...messages[2], body: '<img src=x onerror="alert(1)">' }])

    renderWithProviders(<ConversationView conversationId={1} />)

    expect(await screen.findByText('<img src=x onerror="alert(1)">')).toBeInTheDocument()
    expect(document.querySelector('img[src="x"]')).toBeNull()
  })
})

describe('Keyboard and screen reader support', () => {
  it('moves focus to the conversation title when it opens', async () => {
    renderWithProviders(<ConversationView conversationId={1} />)

    expect(await screen.findByRole('heading', { name: 'Jeremie' })).toHaveFocus()
  })

  it('lets keyboard users reach the message history to scroll it', async () => {
    renderWithProviders(<ConversationView conversationId={1} />)
    await screen.findByText('Oui, venez à 19h !')

    await userEvent.tab()

    expect(log()).toHaveFocus()
    await userEvent.tab()
    expect(input()).toHaveFocus()
  })
})

describe('Unsent messages', () => {
  it('keeps what was typed when leaving the conversation and coming back', async () => {
    const { unmount } = renderWithProviders(<ConversationView conversationId={1} />)
    await userEvent.type(await screen.findByRole('textbox', { name: 'Message à Jeremie' }), 'À ce soir')
    unmount()

    renderWithProviders(<ConversationView conversationId={1} />)

    expect(await screen.findByRole('textbox', { name: 'Message à Jeremie' })).toHaveValue('À ce soir')
  })

  it('keeps one draft per conversation', async () => {
    const { unmount } = renderWithProviders(<ConversationView conversationId={1} />)
    await userEvent.type(await screen.findByRole('textbox', { name: 'Message à Jeremie' }), 'Pour Jeremie')
    unmount()

    renderWithProviders(<ConversationView conversationId={2} />)

    expect(await screen.findByRole('textbox', { name: 'Message à Patrick' })).toHaveValue('')
  })

  it('forgets the draft once the message is sent', async () => {
    sendMessageMock.mockImplementation(async (input) => ({ ...input, id: 50, timestamp: 1700000000 }))
    const { unmount } = renderWithProviders(<ConversationView conversationId={1} />)
    await userEvent.type(await screen.findByRole('textbox', { name: 'Message à Jeremie' }), 'Envoyé{Enter}')
    await waitFor(() => expect(sendMessageMock).toHaveBeenCalled())
    unmount()

    renderWithProviders(<ConversationView conversationId={1} />)

    expect(await screen.findByRole('textbox', { name: 'Message à Jeremie' })).toHaveValue('')
  })

  it('still works when the browser refuses storage', async () => {
    const setItem = jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError')
    })
    renderWithProviders(<ConversationView conversationId={1} />)

    await userEvent.type(await screen.findByRole('textbox', { name: 'Message à Jeremie' }), 'Bonjour')

    expect(screen.getByRole('textbox', { name: 'Message à Jeremie' })).toHaveValue('Bonjour')
    setItem.mockRestore()
  })
})

describe('Unsent messages and the demo user switcher', () => {
  it('keeps drafts separate for each user', async () => {
    const { unmount } = renderWithProviders(<ConversationView conversationId={1} />)
    await userEvent.type(await screen.findByRole('textbox', { name: 'Message à Jeremie' }), 'Écrit par Thibaut')
    unmount()

    // Jeremie (2) opens the same conversation: Thibaut's draft is not his.
    act(() => setLoggedUserId(2))
    renderWithProviders(<ConversationView conversationId={1} />)

    expect(await screen.findByRole('textbox', { name: 'Message à Thibaut' })).toHaveValue('')
  })
})
