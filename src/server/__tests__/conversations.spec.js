/** @jest-environment node */
const jsonServer = require('json-server')
const { createConversationsMiddleware } = require('../middleware/conversations')

// An in-memory json-server database: tests never touch db.json.
const createDb = () =>
  jsonServer.router({
    users: [
      { id: 1, nickname: 'Thibaut' },
      { id: 2, nickname: 'Jeremie' },
      { id: 3, nickname: 'Patrick' },
    ],
    conversations: [
      { id: 1, senderId: 1, senderNickname: 'Thibaut', recipientId: 2, recipientNickname: 'Jeremie', lastMessageTimestamp: 100 },
      { id: 2, senderId: 3, senderNickname: 'Patrick', recipientId: 1, recipientNickname: 'Thibaut', lastMessageTimestamp: 200 },
    ],
    messages: [],
  }).db

const call = (db, { method, path, query = {}, body }) => {
  const res = { status: jest.fn(() => res), json: jest.fn(() => res) }
  const next = jest.fn()
  createConversationsMiddleware(db)({ method, path, query, body }, res, next)
  return { res, next }
}

describe('GET /conversations/:userId', () => {
  it('returns the conversations where the user is sender or recipient', () => {
    const { res } = call(createDb(), { method: 'GET', path: '/conversations', query: { senderId: '1' } })

    expect(res.json.mock.calls[0][0].map((c) => c.id)).toEqual([1, 2])
  })

  it('sees conversations created after the server started', () => {
    const db = createDb()
    db.get('conversations').push({ id: 3, senderId: 2, recipientId: 3, lastMessageTimestamp: 300 }).write()

    const { res } = call(db, { method: 'GET', path: '/conversations', query: { senderId: '3' } })

    expect(res.json.mock.calls[0][0].map((c) => c.id)).toEqual([2, 3])
  })
})

describe('POST /conversations/:userId', () => {
  const post = (body) => call(createDb(), { method: 'POST', path: '/conversations', body })

  it('lets a valid new conversation through', () => {
    expect(post({ senderId: 2, recipientId: 3 }).next).toHaveBeenCalled()
  })

  it.each([
    ['with oneself', { senderId: 1, recipientId: 1 }],
    ['with an unknown user', { senderId: 1, recipientId: 99 }],
    ['without ids', {}],
    ['that already exists', { senderId: 2, recipientId: 1 }],
  ])('refuses a conversation %s', (_case, body) => {
    const { res, next } = post(body)

    expect(res.status).toHaveBeenCalledWith(400)
    expect(next).not.toHaveBeenCalled()
  })
})

describe('POST /messages/:conversationId', () => {
  const message = { conversationId: 1, authorId: 1, body: 'Bonjour', timestamp: 500 }
  const post = (db, body, conversationId = String(body.conversationId)) =>
    call(db, { method: 'POST', path: '/messages', query: { conversationId }, body })

  it('updates the date of the conversation', () => {
    const db = createDb()

    const { next } = post(db, message)

    expect(next).toHaveBeenCalled()
    expect(db.get('conversations').find({ id: 1 }).value().lastMessageTimestamp).toBe(500)
  })

  it.each([
    ['to an unknown conversation', { ...message, conversationId: 42 }],
    ['from someone outside the conversation', { ...message, authorId: 3 }],
    ['with an empty body', { ...message, body: '   ' }],
    ['without a timestamp', { ...message, timestamp: undefined }],
  ])('refuses a message %s', (_case, body) => {
    const db = createDb()

    const { res, next } = post(db, body)

    expect(res.status).toHaveBeenCalledWith(400)
    expect(next).not.toHaveBeenCalled()
    expect(db.get('conversations').find({ id: 1 }).value().lastMessageTimestamp).toBe(100)
  })

  it('refuses a body that does not match the URL', () => {
    const { res } = post(createDb(), message, '2')

    expect(res.status).toHaveBeenCalledWith(400)
  })
})
