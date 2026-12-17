/** The API stores dates as Unix timestamps in seconds. */
export type UnixSeconds = number

const LOCALE = 'fr-FR'

const timeFormat = new Intl.DateTimeFormat(LOCALE, { hour: '2-digit', minute: '2-digit' })
const dayMonthFormat = new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'short' })
const fullDateFormat = new Intl.DateTimeFormat(LOCALE, { day: '2-digit', month: '2-digit', year: 'numeric' })
const longDateTimeFormat = new Intl.DateTimeFormat(LOCALE, { dateStyle: 'long', timeStyle: 'short' })

export const nowInSeconds = (): UnixSeconds => Math.floor(Date.now() / 1000)

export const fromUnixSeconds = (timestamp: UnixSeconds): Date => new Date(timestamp * 1000)

/** For the `dateTime` attribute of <time>. */
export const toIsoString = (timestamp: UnixSeconds): string => fromUnixSeconds(timestamp).toISOString()

const isSameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString()

/** Short date for the conversation list: "14:05" today, "24 avr." this year, "24/04/2021" before. */
export function formatConversationDate(timestamp: UnixSeconds, now: Date = new Date()): string {
  const date = fromUnixSeconds(timestamp)
  if (isSameDay(date, now)) return timeFormat.format(date)
  if (date.getFullYear() === now.getFullYear()) return dayMonthFormat.format(date)
  return fullDateFormat.format(date)
}

/** Time shown under a message bubble. */
export const formatMessageTime = (timestamp: UnixSeconds): string => timeFormat.format(fromUnixSeconds(timestamp))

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
