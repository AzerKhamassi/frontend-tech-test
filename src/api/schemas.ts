import { z } from 'zod'

const idSchema = z.number().int().positive()
/** Unix timestamp in seconds. The swagger types it as a string in places, so accept both. */
const timestampSchema = z.coerce.number().int().nonnegative()

export const conversationSchema = z.object({
  id: idSchema,
  senderId: idSchema,
  senderNickname: z.string(),
  recipientId: idSchema,
  recipientNickname: z.string(),
  lastMessageTimestamp: timestampSchema,
})

export const messageSchema = z.object({
  id: idSchema,
  conversationId: idSchema,
  authorId: idSchema,
  timestamp: timestampSchema,
  body: z.string(),
})

/**
 * The API also returns each user's `token`. It is left out on purpose:
 * zod drops unknown keys, so tokens never reach the UI state.
 */
export const userSchema = z.object({
  id: idSchema,
  nickname: z.string(),
})

export const createdResourceSchema = z.object({ id: idSchema })

/**
 * Validates a list item by item and drops the invalid ones,
 * so one corrupt record does not break the whole screen.
 */
export function listOf<T extends z.ZodTypeAny>(item: T) {
  return z.array(z.unknown()).transform((items) =>
    items.flatMap((raw) => {
      const result = item.safeParse(raw)
      if (!result.success && process.env.NODE_ENV !== 'production') {
        console.warn('[api] Dropped an invalid item', result.error.issues)
      }
      return result.success ? [result.data as z.output<T>] : []
    }),
  )
}
