import type { Conversation } from '@/types/conversation'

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
