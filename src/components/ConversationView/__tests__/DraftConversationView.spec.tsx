import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createConversation, getConversations } from '@/api/conversations'
import { ApiError } from '@/api/httpClient'
import { sendMessage } from '@/api/messages'
import { getUsers } from '@/api/users'
import { ConversationList } from '@/components/ConversationList/ConversationList'
import { conversations, users } from '@/test/fixtures'
import { renderWithProviders } from '@/test/renderWithProviders'
import type { Conversation } from '@/types/conversation'
import { DraftConversationView } from '../DraftConversationView'

const replace = jest.fn().mockResolvedValue(true)
jest.mock('next/router', () => ({ useRouter: () => ({ replace, push: jest.fn() }) }))
jest.mock('@/api/conversations')
jest.mock('@/api/messages')
jest.mock('@/api/users')
const createConversationMock = jest.mocked(createConversation)
const sendMessageMock = jest.mocked(sendMessage)

const withAmandine: Conversation = {
  id: 7,
  senderId: 1,
  senderNickname: 'Thibaut',
  recipientId: 5,
  recipientNickname: 'Amandine',
  lastMessageTimestamp: 1700000000,
}
const firstMessage = { id: 10, conversationId: 7, authorId: 1, body: 'Bonjour !', timestamp: 1700000100 }

const input = () => screen.getByRole('textbox', { name: 'Message à Amandine' })
const writeAndSend = async (text: string) => {
  await userEvent.type(input(), text)
  await userEvent.click(screen.getByRole('button', { name: 'Envoyer le message' }))
}

beforeEach(() => {
  jest.mocked(getConversations).mockResolvedValue(conversations)
  jest.mocked(getUsers).mockResolvedValue(users)
})

describe('DraftConversationView', () => {
  it('shows the recipient and an empty conversation, without creating anything', async () => {
    renderWithProviders(<DraftConversationView recipientId={5} />)

    expect(await screen.findByRole('heading', { name: 'Amandine' })).toHaveFocus()
    expect(screen.getByText('Écrivez votre premier message à Amandine.')).toBeInTheDocument()
    expect(createConversationMock).not.toHaveBeenCalled()
  })

  it('creates the conversation with the first message, then opens it', async () => {
    createConversationMock.mockResolvedValue(withAmandine)
    sendMessageMock.mockResolvedValue(firstMessage)
    const { queryClient } = renderWithProviders(<DraftConversationView recipientId={5} />)
    await screen.findByRole('heading', { name: 'Amandine' })

    await writeAndSend('Bonjour !')

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/conversations/7'))
    expect(createConversationMock).toHaveBeenCalledWith({ id: 1, nickname: 'Thibaut' }, { id: 5, nickname: 'Amandine' })
    expect(sendMessageMock).toHaveBeenCalledWith({ conversationId: 7, authorId: 1, body: 'Bonjour !' })
    // The conversation opens with its message, without another request.
    expect(queryClient.getQueryData(['messages', 7])).toEqual([firstMessage])
  })

  it('shows the first message at once while it is sent', async () => {
    createConversationMock.mockReturnValue(new Promise(() => undefined))
    renderWithProviders(<DraftConversationView recipientId={5} />)
    await screen.findByRole('heading', { name: 'Amandine' })

    await writeAndSend('Bonjour !')

    const log = screen.getByRole('log', { name: 'Messages avec Amandine' })
    expect(within(log).getByText('Bonjour !')).toBeInTheDocument()
    expect(within(log).getByText('Envoi…')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Envoyer le message' })).toBeDisabled()
  })

  it('gives the text back when the conversation cannot be created', async () => {
    createConversationMock.mockRejectedValue(new ApiError('http', 'Unavailable', 503))
    renderWithProviders(<DraftConversationView recipientId={5} />)
    await screen.findByRole('heading', { name: 'Amandine' })

    await writeAndSend('Bonjour !')

    expect(await screen.findByRole('alert')).toHaveTextContent("Votre message n'a pas pu être envoyé")
    expect(input()).toHaveValue('Bonjour !')
    expect(sendMessageMock).not.toHaveBeenCalled()
    expect(replace).not.toHaveBeenCalled()
  })

  it('reuses the created conversation when only the message failed', async () => {
    createConversationMock.mockResolvedValue(withAmandine)
    sendMessageMock.mockRejectedValueOnce(new ApiError('http', 'Unavailable', 503)).mockResolvedValueOnce(firstMessage)
    renderWithProviders(<DraftConversationView recipientId={5} />)
    await screen.findByRole('heading', { name: 'Amandine' })

    await writeAndSend('Bonjour !')
    expect(await screen.findByRole('alert')).toBeInTheDocument()
    // Still the draft: the user keeps their text and can retry.
    expect(input()).toHaveValue('Bonjour !')
    await userEvent.click(screen.getByRole('button', { name: 'Envoyer le message' }))

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/conversations/7'))
    expect(createConversationMock).toHaveBeenCalledTimes(1)
    expect(sendMessageMock).toHaveBeenCalledTimes(2)
  })

  it('opens the existing conversation instead of a draft', async () => {
    renderWithProviders(<DraftConversationView recipientId={4} />)

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/conversations/3'))
  })

  it.each([
    ['an unknown user', 99],
    ['the logged user', 1],
  ])('says "not found" for %s', async (_case, recipientId) => {
    renderWithProviders(<DraftConversationView recipientId={recipientId} />)

    expect(await screen.findByText('Conversation introuvable')).toBeInTheDocument()
  })
})

describe('A conversation the server does not return yet', () => {
  it('stays in the list after a refetch', async () => {
    createConversationMock.mockResolvedValue(withAmandine)
    sendMessageMock.mockResolvedValue(firstMessage)
    // The server keeps answering without the new conversation (lagging replica, stale cache…).
    const { queryClient } = renderWithProviders(
      <>
        <ConversationList />
        <DraftConversationView recipientId={5} />
      </>,
    )
    await screen.findByRole('heading', { name: 'Amandine' })
    expect(screen.queryByRole('link', { name: /Amandine/ })).not.toBeInTheDocument()

    await writeAndSend('Bonjour !')
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/conversations/7'))
    await act(() => queryClient.refetchQueries({ queryKey: ['conversations', 1] }))

    expect(screen.getByRole('link', { name: /Amandine/ })).toHaveAttribute('href', '/conversations/7')
  })
})
