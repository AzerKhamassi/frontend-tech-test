import type { Conversation } from '@/types/conversation'
import type { User } from '@/types/user'
import { nowInSeconds } from '@/domain/date'
import { ApiError, request, toPathId } from './httpClient'
import { conversationSchema, createdResourceSchema, listOf } from './schemas'

/** Conversations where the user is either the sender or the recipient. */
export async function getConversations(userId: User['id'], signal?: AbortSignal): Promise<Conversation[]> {
  try {
    return await request(`/conversations/${toPathId(userId)}`, { schema: listOf(conversationSchema), signal })
  } catch (error) {
    // The API answers 404 when the user has no conversation yet.
    if (error instanceof ApiError && error.isNotFound) return []
    throw error
  }
}

/**
 * The mock server stores the body as it is, so the client sends a complete
 * conversation rather than only the `recipientId` from the swagger.
 */
export async function createConversation(sender: User, recipient: User): Promise<Conversation> {
  const conversation: Omit<Conversation, 'id'> = {
    senderId: sender.id,
    senderNickname: sender.nickname,
    recipientId: recipient.id,
    recipientNickname: recipient.nickname,
    lastMessageTimestamp: nowInSeconds(),
  }
  const { id } = await request(`/conversations/${toPathId(sender.id)}`, {
    method: 'POST',
    body: conversation,
    schema: createdResourceSchema,
  })
  return { ...conversation, id }
}
