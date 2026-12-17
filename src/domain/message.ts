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

/** Oldest first; the id breaks ties between messages sent in the same second. Returns a new array. */
export function sortChronologically(messages: readonly Message[]): Message[] {
  return [...messages].sort((a, b) => a.timestamp - b.timestamp || a.id - b.id)
}
