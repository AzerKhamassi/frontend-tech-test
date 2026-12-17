import { formatLongDateTime, formatMessageTime, toIsoString } from '@/domain/date'
import { isPendingMessage } from '@/domain/message'
import { useNow } from '@/hooks/useNow'
import type { Message } from '@/types/message'
import styles from './ConversationView.module.css'

interface MessageBubbleProps {
  message: Message
  mine: boolean
  authorName: string
  /** Shown above the first message of a series from the correspondent. */
  showAuthor: boolean
}

export function MessageBubble({ message, mine, authorName, showAuthor }: Readonly<MessageBubbleProps>) {
  const pending = isPendingMessage(message)
  const now = useNow()

  return (
    <li className={styles.message} data-author={mine ? 'me' : 'them'} data-pending={pending || undefined}>
      {showAuthor && (
        <span className={styles.author} aria-hidden="true">
          {authorName}
        </span>
      )}
      <p className={styles.bubble}>
        <span className="visually-hidden">{authorName} : </span>
        {/* Rendered as text by React: user content can never inject HTML. */}
        <span>{message.body}</span>
      </p>
      <span className={styles.meta}>
        {pending ? (
          'Envoi…'
        ) : (
          <time dateTime={toIsoString(message.timestamp)} title={formatLongDateTime(message.timestamp)}>
            {formatMessageTime(message.timestamp, now)}
          </time>
        )}
      </span>
    </li>
  )
}
