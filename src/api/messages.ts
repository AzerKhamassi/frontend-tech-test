import type { Conversation } from '@/types/conversation'
import type { Message } from '@/types/message'
import type { User } from '@/types/user'
import { nowInSeconds } from '@/domain/date'
import { ApiError, request, toPathId } from './httpClient'
import { createdResourceSchema, listOf, messageSchema } from './schemas'

export async function getMessages(conversationId: Conversation['id'], signal?: AbortSignal): Promise<Message[]> {
  try {
    return await request(`/messages/${toPathId(conversationId)}`, { schema: listOf(messageSchema), signal })
  } catch (error) {
    // The API answers 404 when the conversation has no message yet.
    if (error instanceof ApiError && error.isNotFound) return []
    throw error
  }
}

export interface SendMessageInput {
  conversationId: Conversation['id']
  authorId: User['id']
  /** Must already be validated with `validateMessageBody`. */
  body: string
}

/**
 * The mock server stores the body as it is, so the client sends a complete
 * message rather than only `body` and `timestamp` from the swagger.
 */
export async function sendMessage({ conversationId, authorId, body }: SendMessageInput): Promise<Message> {
  const message: Omit<Message, 'id'> = { conversationId, authorId, body, timestamp: nowInSeconds() }
  const { id } = await request(`/messages/${toPathId(conversationId)}`, {
    method: 'POST',
    body: message,
    schema: createdResourceSchema,
  })
  return { ...message, id }
}
