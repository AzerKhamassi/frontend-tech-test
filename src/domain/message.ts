import type { Message } from '@/types/message'

export const MAX_MESSAGE_LENGTH = 1000

export type MessageValidation =
  | { valid: true; value: string }
  | { valid: false; reason: 'empty' | 'too-long' }

/** Single source of truth for what can be sent, used by the form and before every request. */
export function validateMessageBody(raw: string): MessageValidation {
  const value = raw.trim()
  if (value.length === 0) return { valid: false, reason: 'empty' }
  if (value.length > MAX_MESSAGE_LENGTH) return { valid: false, reason: 'too-long' }
  return { valid: true, value }
}

/**
 * Oldest first; the id breaks ties between messages sent in the same second.
 * Messages still being sent always come last, in the order they were written.
 * Returns a new array.
 */
export function sortChronologically(messages: readonly Message[]): Message[] {
  return [...messages].sort((a, b) => {
    const aPending = isPendingMessage(a)
    if (aPending !== isPendingMessage(b)) return aPending ? 1 : -1
    if (aPending) return b.id - a.id // -1 was written before -2
    return a.timestamp - b.timestamp || a.id - b.id
  })
}

/**
 * Messages shown before the server confirms them get a negative temporary id.
 * Real ids are always positive (checked by the API schema), so the two never clash.
 */
export const isPendingMessage = (message: Message): boolean => message.id < 0

let lastTemporaryId = 0
export const createTemporaryId = (): number => --lastTemporaryId
