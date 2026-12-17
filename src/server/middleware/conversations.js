// Business rules json-server cannot express on its own.
// The routes in routes.json are already rewritten when these run, e.g.
// GET /conversations/1 arrives as GET /conversations?senderId=1.

const isPositiveInteger = (value) => Number.isSafeInteger(value) && value > 0

const badRequest = (res, error) => res.status(400).json({ error })

const createConversationsMiddleware = (db) => (req, res, next) => {
  const conversations = () => db.get('conversations')

  // A user's conversations are those where they are the sender OR the recipient.
  if (req.method === 'GET' && req.path === '/conversations' && req.query.senderId !== undefined) {
    const userId = Number(req.query.senderId)
    res.status(200).json(conversations().filter((c) => c.senderId === userId || c.recipientId === userId).value())
    return
  }

  if (req.method === 'POST' && req.path === '/conversations') {
    const { senderId, recipientId } = req.body ?? {}
    const users = db.get('users')
    if (!isPositiveInteger(senderId) || !isPositiveInteger(recipientId) || senderId === recipientId) {
      return badRequest(res, 'senderId and recipientId must be two different user ids')
    }
    if (!users.find({ id: senderId }).value() || !users.find({ id: recipientId }).value()) {
      return badRequest(res, 'Unknown user')
    }
    const exists = conversations()
      .find(
        (c) =>
          (c.senderId === senderId && c.recipientId === recipientId) ||
          (c.senderId === recipientId && c.recipientId === senderId),
      )
      .value()
    if (exists) return badRequest(res, 'A conversation between these users already exists')
    return next()
  }

  if (req.method === 'POST' && req.path === '/messages') {
    const { conversationId, authorId, body, timestamp } = req.body ?? {}
    const conversation = conversations().find({ id: conversationId })
    const value = conversation.value()
    if (!value || Number(req.query.conversationId) !== conversationId) {
      return badRequest(res, 'Unknown conversation')
    }
    if (authorId !== value.senderId && authorId !== value.recipientId) {
      return badRequest(res, 'The author is not part of this conversation')
    }
    if (typeof body !== 'string' || body.trim() === '' || !isPositiveInteger(timestamp)) {
      return badRequest(res, 'A message needs a non-empty body and a timestamp')
    }
    // Keep the conversation list sorted by activity.
    conversation.assign({ lastMessageTimestamp: Math.max(value.lastMessageTimestamp, timestamp) }).write()
    return next()
  }

  next()
}

module.exports = { createConversationsMiddleware }
