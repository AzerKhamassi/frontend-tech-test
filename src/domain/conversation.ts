import type { Conversation } from '@/types/conversation'
import type { User } from '@/types/user'

/**
 * The logged user can be either the sender or the recipient of a conversation:
 * returns the other participant.
 */
export function getCorrespondent(conversation: Conversation, userId: User['id']): User {
  return conversation.senderId === userId
    ? { id: conversation.recipientId, nickname: conversation.recipientNickname }
    : { id: conversation.senderId, nickname: conversation.senderNickname }
}

/** Most recent activity first. Returns a new array. */
export function sortByMostRecent(conversations: readonly Conversation[]): Conversation[] {
  return [...conversations].sort((a, b) => b.lastMessageTimestamp - a.lastMessageTimestamp || b.id - a.id)
}

/**
 * Read-your-writes: a conversation the user just created stays visible even if
 * the server (a lagging replica, a cache) does not return it yet.
 * Returns the merged list, and the created conversations the server still lacks.
 */
export function mergeCreatedConversations(
  fromServer: readonly Conversation[],
  created: readonly Conversation[],
): { conversations: Conversation[]; pending: Conversation[] } {
  const known = new Set(fromServer.map((c) => c.id))
  const pending = created.filter((c) => !known.has(c.id))
  return { conversations: [...fromServer, ...pending], pending }
}
