import { createConversation, getConversations } from '../conversations'
import { getMessages, sendMessage } from '../messages'
import { getUsers } from '../users'

const fetchMock = jest.fn()

const jsonResponse = (data: unknown, status = 200) =>
  ({ ok: status >= 200 && status < 300, status, json: async () => data }) as Response

const NOW_MS = 1_700_000_000_000
const NOW_S = NOW_MS / 1000

const conversation = {
  id: 1,
  senderId: 1,
  senderNickname: 'Thibaut',
  recipientId: 2,
  recipientNickname: 'Jeremie',
  lastMessageTimestamp: 1625637849,
}

beforeEach(() => {
  fetchMock.mockReset()
  global.fetch = fetchMock
  jest.spyOn(Date, 'now').mockReturnValue(NOW_MS)
  jest.spyOn(console, 'warn').mockImplementation(() => undefined)
})

afterEach(() => {
  jest.restoreAllMocks()
})

const lastCall = () => {
  const [url, init] = fetchMock.mock.calls[fetchMock.mock.calls.length - 1]
  return { url, init, body: init.body ? JSON.parse(init.body) : undefined }
}

describe('getConversations', () => {
  it('fetches the conversations of the user', async () => {
    fetchMock.mockResolvedValue(jsonResponse([conversation]))

    await expect(getConversations(1)).resolves.toEqual([conversation])
    expect(lastCall().url).toBe('http://localhost:3005/conversations/1')
  })

  it('drops invalid items instead of failing the whole list', async () => {
    fetchMock.mockResolvedValue(jsonResponse([conversation, { id: 'broken' }]))

    await expect(getConversations(1)).resolves.toEqual([conversation])
  })

  it('returns an empty list on 404', async () => {
    fetchMock.mockResolvedValue(jsonResponse({}, 404))

    await expect(getConversations(1)).resolves.toEqual([])
  })

  it('rethrows other errors', async () => {
    fetchMock.mockResolvedValue(jsonResponse({}, 503))

    await expect(getConversations(1)).rejects.toMatchObject({ status: 503 })
  })
})

describe('createConversation', () => {
  it('sends a complete conversation and returns it with its new id', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ id: 7 }))

    const created = await createConversation({ id: 1, nickname: 'Thibaut' }, { id: 4, nickname: 'Elodie' })

    const expected = {
      senderId: 1,
      senderNickname: 'Thibaut',
      recipientId: 4,
      recipientNickname: 'Elodie',
      lastMessageTimestamp: NOW_S,
    }
    expect(lastCall()).toMatchObject({ url: 'http://localhost:3005/conversations/1', body: expected })
    expect(lastCall().init.method).toBe('POST')
    expect(created).toEqual({ ...expected, id: 7 })
  })
})

describe('getMessages', () => {
  it('fetches the messages and accepts string timestamps', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse([{ id: 1, conversationId: 1, authorId: 2, timestamp: '1625637849', body: 'Bonjour' }]),
    )

    await expect(getMessages(1)).resolves.toEqual([
      { id: 1, conversationId: 1, authorId: 2, timestamp: 1625637849, body: 'Bonjour' },
    ])
    expect(lastCall().url).toBe('http://localhost:3005/messages/1')
  })

  it('returns an empty list on 404', async () => {
    fetchMock.mockResolvedValue(jsonResponse({}, 404))

    await expect(getMessages(3)).resolves.toEqual([])
  })
})

describe('sendMessage', () => {
  it('sends a complete message and returns it with its new id', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ id: 12, extra: true }))

    const sent = await sendMessage({ conversationId: 1, authorId: 1, body: 'Salut' })

    const expected = { conversationId: 1, authorId: 1, body: 'Salut', timestamp: NOW_S }
    expect(lastCall()).toMatchObject({ url: 'http://localhost:3005/messages/1', body: expected })
    expect(sent).toEqual({ ...expected, id: 12 })
  })
})

describe('getUsers', () => {
  it('never keeps the auth token of other users', async () => {
    fetchMock.mockResolvedValue(jsonResponse([{ id: 1, nickname: 'Thibaut', token: 'secret' }]))

    await expect(getUsers()).resolves.toEqual([{ id: 1, nickname: 'Thibaut' }])
  })
})
