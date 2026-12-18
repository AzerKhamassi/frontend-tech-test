/** The API stores dates as Unix timestamps in seconds. */
export type UnixSeconds = number // NOSONAR: the name documents the unit (S6564)

const LOCALE = 'fr-FR'

const timeFormat = new Intl.DateTimeFormat(LOCALE, { hour: '2-digit', minute: '2-digit' })
const dayMonthFormat = new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'short' })
const fullDateFormat = new Intl.DateTimeFormat(LOCALE, { day: '2-digit', month: '2-digit', year: 'numeric' })
const longDateTimeFormat = new Intl.DateTimeFormat(LOCALE, { dateStyle: 'long', timeStyle: 'short' })
const relativeFormat = new Intl.RelativeTimeFormat(LOCALE, { style: 'short' })

export const nowInSeconds = (): UnixSeconds => Math.floor(Date.now() / 1000)

export const fromUnixSeconds = (timestamp: UnixSeconds): Date => new Date(timestamp * 1000)

/** For the `dateTime` attribute of <time>. */
export const toIsoString = (timestamp: UnixSeconds): string => fromUnixSeconds(timestamp).toISOString()

const isSameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString()

/**
 * "À l'instant" under a minute, "il y a 5 min" under an hour, otherwise null
 * (an exact time or date reads better). A date slightly in the future, from a
 * clock difference with the server, counts as "just now".
 */
export function formatRelativeTime(timestamp: UnixSeconds, now: Date = new Date()): string | null {
  const minutes = Math.floor((now.getTime() / 1000 - timestamp) / 60)
  if (minutes < 1) return "À l'instant"
  if (minutes < 60) return relativeFormat.format(-minutes, 'minute')
  return null
}

/** Short date for the conversation list: "il y a 5 min", "14:05" today, "24 avr." this year, "24/04/2021" before. */
export function formatConversationDate(timestamp: UnixSeconds, now: Date = new Date()): string {
  const relative = formatRelativeTime(timestamp, now)
  if (relative) return relative
  const date = fromUnixSeconds(timestamp)
  if (isSameDay(date, now)) return timeFormat.format(date)
  if (date.getFullYear() === now.getFullYear()) return dayMonthFormat.format(date)
  return fullDateFormat.format(date)
}

/** Time shown under a message bubble: "il y a 5 min" for recent ones, else "14:05". */
export const formatMessageTime = (timestamp: UnixSeconds, now: Date = new Date()): string =>
  formatRelativeTime(timestamp, now) ?? timeFormat.format(fromUnixSeconds(timestamp))

/** Complete date, for tooltips and screen readers. */
export const formatLongDateTime = (timestamp: UnixSeconds): string =>
  longDateTimeFormat.format(fromUnixSeconds(timestamp))

const dayFormat = new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'long', year: 'numeric' })

/** True when both timestamps fall on the same calendar day. */
export const isSameDayTimestamp = (a: UnixSeconds, b: UnixSeconds): boolean =>
  isSameDay(fromUnixSeconds(a), fromUnixSeconds(b))

/** Separator between days in a conversation: "Aujourd'hui", "Hier" or "7 juillet 2021". */
export function formatDayLabel(timestamp: UnixSeconds, now: Date = new Date()): string {
  const date = fromUnixSeconds(timestamp)
  if (isSameDay(date, now)) return "Aujourd'hui"
  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)
  if (isSameDay(date, yesterday)) return 'Hier'
  return dayFormat.format(date)
}
