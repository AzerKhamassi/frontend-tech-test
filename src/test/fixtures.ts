import type { Conversation } from '@/types/conversation'
import type { Message } from '@/types/message'
import type { User } from '@/types/user'

/** Same shape as src/server/db.json. The logged user is Thibaut (id 1). */
export const conversations: Conversation[] = [
  {
    id: 1,
    senderId: 1,
    senderNickname: 'Thibaut',
    recipientId: 2,
    recipientNickname: 'Jeremie',
    lastMessageTimestamp: 1625637849,
  },
  {
    id: 2,
    senderId: 1,
    senderNickname: 'Thibaut',
    recipientId: 3,
    recipientNickname: 'Patrick',
    lastMessageTimestamp: 1620284667,
  },
  {
    id: 3,
    senderId: 4,
    senderNickname: 'Elodie',
    recipientId: 1,
    recipientNickname: 'Thibaut',
    lastMessageTimestamp: 1625648667,
  },
]

/** Conversation 1 between Thibaut (1, logged user) and Jeremie (2). */
export const messages: Message[] = [
  { id: 1, conversationId: 1, timestamp: 1625637849, authorId: 1, body: 'Bonjour, il est toujours disponible ?' },
  { id: 2, conversationId: 1, timestamp: 1625637867, authorId: 1, body: 'Je peux passer ce soir.' },
  { id: 3, conversationId: 1, timestamp: 1625648667, authorId: 2, body: 'Oui, venez à 19h !' },
]

/** Users as the client keeps them (no token). Amandine has no conversation with Thibaut yet. */
export const users: User[] = [
  { id: 1, nickname: 'Thibaut' },
  { id: 2, nickname: 'Jeremie' },
  { id: 3, nickname: 'Patrick' },
  { id: 4, nickname: 'Elodie' },
  { id: 5, nickname: 'Amandine' },
]
