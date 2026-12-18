// Business rules json-server cannot express on its own.
// The routes in routes.json are already rewritten when these run, e.g.
// GET /conversations/1 arrives as GET /conversations?senderId=1.

const isPositiveInteger = (value) => Number.isSafeInteger(value) && value > 0

const badRequest = (res, error) => res.status(400).json({ error })

/** A user's conversations are those where they are the sender OR the recipient. */
function listConversations(db, req, res) {
  const userId = Number(req.query.senderId)
  const own = db
    .get('conversations')
    .filter((c) => c.senderId === userId || c.recipientId === userId)
    .value()
  res.status(200).json(own)
}

/** Returns why a new conversation is refused, or null when it is valid. */
function newConversationError(db, { senderId, recipientId } = {}) {
  if (!isPositiveInteger(senderId) || !isPositiveInteger(recipientId) || senderId === recipientId) {
    return 'senderId and recipientId must be two different user ids'
  }
  const users = db.get('users')
  if (!users.find({ id: senderId }).value() || !users.find({ id: recipientId }).value()) {
    return 'Unknown user'
  }
  const betweenThem = (c) =>
    (c.senderId === senderId && c.recipientId === recipientId) ||
    (c.senderId === recipientId && c.recipientId === senderId)
  if (db.get('conversations').find((c) => betweenThem(c)).value()) {
    return 'A conversation between these users already exists'
  }
  return null
}

/** Returns why a new message is refused, or null when it is valid. */
function newMessageError(conversation, urlConversationId, { conversationId, authorId, body, timestamp } = {}) {
  if (!conversation || urlConversationId !== conversationId) return 'Unknown conversation'
  if (authorId !== conversation.senderId && authorId !== conversation.recipientId) {
    return 'The author is not part of this conversation'
  }
  if (typeof body !== 'string' || body.trim() === '' || !isPositiveInteger(timestamp)) {
    return 'A message needs a non-empty body and a timestamp'
  }
  return null
}

const createConversationsMiddleware = (db) => (req, res, next) => {
  if (req.method === 'GET' && req.path === '/conversations' && req.query.senderId !== undefined) {
    return listConversations(db, req, res)
  }

  if (req.method === 'POST' && req.path === '/conversations') {
    const error = newConversationError(db, req.body ?? undefined)
    return error ? badRequest(res, error) : next()
  }

  if (req.method === 'POST' && req.path === '/messages') {
    const message = req.body ?? undefined
    const conversation = db.get('conversations').find({ id: message?.conversationId })
    const error = newMessageError(conversation.value(), Number(req.query.conversationId), message)
    if (error) return badRequest(res, error)
    // Keep the conversation list sorted by activity.
    const lastMessageTimestamp = Math.max(conversation.value().lastMessageTimestamp, message.timestamp)
    conversation.assign({ lastMessageTimestamp }).write()
    return next()
  }

  next()
}

module.exports = { createConversationsMiddleware }
