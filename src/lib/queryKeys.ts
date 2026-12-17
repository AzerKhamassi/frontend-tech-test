import type { Conversation } from '@/types/conversation'
import type { User } from '@/types/user'

/** Every cache key in one place, so invalidations cannot drift from queries. */
export const queryKeys = {
  conversations: (userId: User['id']) => ['conversations', userId] as const,
  /** Conversations created in this session that the server may not return yet. */
  createdConversations: (userId: User['id']) => ['createdConversations', userId] as const,
  messages: (conversationId: Conversation['id']) => ['messages', conversationId] as const,
  users: () => ['users'] as const,
}
