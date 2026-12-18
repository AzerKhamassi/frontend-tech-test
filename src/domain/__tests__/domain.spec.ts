import type { Conversation } from '@/types/conversation'
import type { Message } from '@/types/message'
import { getCorrespondent, mergeCreatedConversations, sortByMostRecent } from '../conversation'
import {
  formatConversationDate,
  formatDayLabel,
  formatMessageTime,
  formatRelativeTime,
  fromUnixSeconds,
  toIsoString,
} from '../date'
import {
  MAX_MESSAGE_LENGTH,
  createTemporaryId,
  isPendingMessage,
  sortChronologically,
  validateMessageBody,
} from '../message'

const conversation = (overrides: Partial<Conversation> = {}): Conversation => ({
  id: 1,
  senderId: 1,
  senderNickname: 'Thibaut',
  recipientId: 2,
  recipientNickname: 'Jeremie',
  lastMessageTimestamp: 0,
  ...overrides,
})

const message = (overrides: Partial<Message> = {}): Message => ({
  id: 1,
  conversationId: 1,
  authorId: 1,
  timestamp: 0,
  body: 'Bonjour',
  ...overrides,
})

describe('getCorrespondent', () => {
  it('returns the recipient when the user is the sender', () => {
    expect(getCorrespondent(conversation(), 1)).toEqual({ id: 2, nickname: 'Jeremie' })
  })

  it('returns the sender when the user is the recipient', () => {
    expect(getCorrespondent(conversation(), 2)).toEqual({ id: 1, nickname: 'Thibaut' })
  })
})

describe('sortByMostRecent', () => {
  it('puts the latest activity first without mutating the input', () => {
    const input = [
      conversation({ id: 1, lastMessageTimestamp: 10 }),
      conversation({ id: 2, lastMessageTimestamp: 30 }),
      conversation({ id: 3, lastMessageTimestamp: 30 }),
    ]

    expect(sortByMostRecent(input).map((c) => c.id)).toEqual([3, 2, 1])
    expect(input.map((c) => c.id)).toEqual([1, 2, 3])
  })
})

describe('sortChronologically', () => {
  it('puts the oldest first and uses the id to break ties', () => {
    const input = [message({ id: 3, timestamp: 20 }), message({ id: 2, timestamp: 10 }), message({ id: 1, timestamp: 10 })]

    expect(sortChronologically(input).map((m) => m.id)).toEqual([1, 2, 3])
  })
})

describe('validateMessageBody', () => {
  it('trims the message', () => {
    expect(validateMessageBody('  Salut  ')).toEqual({ valid: true, value: 'Salut' })
  })

  it.each(['', '   ', '\n\t'])('rejects an empty message %p', (raw) => {
    expect(validateMessageBody(raw)).toEqual({ valid: false, reason: 'empty' })
  })

  it('accepts the maximum length and rejects anything longer', () => {
    expect(validateMessageBody('a'.repeat(MAX_MESSAGE_LENGTH)).valid).toBe(true)
    expect(validateMessageBody('a'.repeat(MAX_MESSAGE_LENGTH + 1))).toEqual({ valid: false, reason: 'too-long' })
  })
})

describe('dates', () => {
  // 7 July 2021, 06:04:09 UTC (tests run in UTC, see jest.config.js)
  const timestamp = 1625637849

  it('converts Unix seconds', () => {
    expect(fromUnixSeconds(timestamp).getTime()).toBe(timestamp * 1000)
    expect(toIsoString(timestamp)).toBe('2021-07-07T06:04:09.000Z')
  })

  it('shows the time for today', () => {
    expect(formatConversationDate(timestamp, new Date('2021-07-07T20:00:00Z'))).toBe('06:04')
  })

  it('shows day and month for this year', () => {
    expect(formatConversationDate(timestamp, new Date('2021-12-01T00:00:00Z'))).toBe('7 juil.')
  })

  it('shows the full date for previous years', () => {
    expect(formatConversationDate(timestamp, new Date('2023-01-01T00:00:00Z'))).toBe('07/07/2021')
  })

  it('formats the time of a message', () => {
    expect(formatMessageTime(timestamp)).toBe('06:04')
  })
})

describe('formatDayLabel', () => {
  const timestamp = 1625637849 // 7 July 2021, 06:04 UTC

  it('says today and yesterday', () => {
    expect(formatDayLabel(timestamp, new Date('2021-07-07T23:00:00Z'))).toBe("Aujourd'hui")
    expect(formatDayLabel(timestamp, new Date('2021-07-08T10:00:00Z'))).toBe('Hier')
  })

  it('writes the full date otherwise', () => {
    expect(formatDayLabel(timestamp, new Date('2021-07-20T10:00:00Z'))).toBe('7 juillet 2021')
  })
})

describe('pending messages', () => {
  it('get unique negative ids', () => {
    const first = createTemporaryId()
    const second = createTemporaryId()
    expect(first).toBeLessThan(0)
    expect(second).toBeLessThan(first)
    expect(isPendingMessage(message({ id: first }))).toBe(true)
    expect(isPendingMessage(message({ id: 1 }))).toBe(false)
  })

  it('always sort after confirmed messages, in the order they were written', () => {
    const input = [message({ id: -2, timestamp: 50 }), message({ id: 7, timestamp: 50 }), message({ id: -1, timestamp: 50 })]

    expect(sortChronologically(input).map((m) => m.id)).toEqual([7, -1, -2])
  })
})

describe('mergeCreatedConversations', () => {
  it('adds created conversations the server does not return yet', () => {
    const fromServer = [conversation({ id: 1 })]
    const created = [conversation({ id: 1 }), conversation({ id: 7 })]

    const { conversations, pending } = mergeCreatedConversations(fromServer, created)

    expect(conversations.map((c) => c.id)).toEqual([1, 7])
    expect(pending.map((c) => c.id)).toEqual([7])
  })
})

describe('formatRelativeTime', () => {
  const now = new Date('2021-07-07T12:00:00Z')
  const secondsAgo = (seconds: number) => now.getTime() / 1000 - seconds
  // Intl separates "il y a" and "min" with non-breaking spaces, so they never wrap apart.
  const plain = (text: string | null) => text?.replace(/\s/g, ' ') ?? null

  it.each([
    [0, "À l'instant"],
    [59, "À l'instant"],
    [-30, "À l'instant"], // server clock slightly ahead
    [60, 'il y a 1 min'],
    [5 * 60 + 30, 'il y a 5 min'],
    [59 * 60, 'il y a 59 min'],
    [60 * 60, null],
  ])('%i seconds ago: %s', (seconds, expected) => {
    expect(plain(formatRelativeTime(secondsAgo(seconds), now))).toBe(expected)
  })

  it('is used by the list and the messages for recent dates only', () => {
    expect(plain(formatConversationDate(secondsAgo(120), now))).toBe('il y a 2 min')
    expect(plain(formatMessageTime(secondsAgo(120), now))).toBe('il y a 2 min')
    expect(formatMessageTime(secondsAgo(3 * 3600), now)).toMatch(/^\d{2}:\d{2}$/)
  })
})
