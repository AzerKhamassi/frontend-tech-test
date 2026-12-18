import { Fragment, useEffect, useRef } from 'react'
import { EmptyState } from '@/components/EmptyState/EmptyState'
import { ErrorState } from '@/components/ErrorState/ErrorState'
import { StaleDataNotice } from '@/components/StaleDataNotice/StaleDataNotice'
import { formatDayLabel, isSameDayTimestamp, toIsoString } from '@/domain/date'
import { useMessages } from '@/hooks/useMessages'
import type { Conversation } from '@/types/conversation'
import type { User } from '@/types/user'
import { MessageBubble } from './MessageBubble'
import { MessagesSkeleton } from './ConversationSkeleton'
import styles from './ConversationView.module.css'

/** Within this distance of the bottom, new messages scroll into view. */
const NEAR_BOTTOM_PX = 80

interface MessageListProps {
  conversationId: Conversation['id']
  userId: User['id']
  correspondent: User
}

export function MessageList({ conversationId, userId, correspondent }: Readonly<MessageListProps>) {
  const { data: messages, error, isError, isFetching, refetch } = useMessages(conversationId)
  const endRef = useRef<HTMLDivElement>(null)
  const wasNearBottom = useRef(true)

  const count = messages?.length ?? 0
  const lastIsMine = messages?.[count - 1]?.authorId === userId
  useEffect(() => {
    // Follow new messages, unless the user scrolled up to read older ones.
    if (wasNearBottom.current || lastIsMine) endRef.current?.scrollIntoView?.({ block: 'end' })
  }, [count, lastIsMine])

  const handleScroll = (event: React.UIEvent<HTMLDivElement>) => {
    const { scrollHeight, scrollTop, clientHeight } = event.currentTarget
    wasNearBottom.current = scrollHeight - scrollTop - clientHeight < NEAR_BOTTOM_PX
  }

  let content
  if (messages) {
    content =
      messages.length === 0 ? (
        <EmptyState title="Aucun message pour l'instant" description={`Écrivez le premier message à ${correspondent.nickname}.`} />
      ) : (
        <ol className={styles.messageList}>
          {messages.map((message, index) => {
            const previous = messages[index - 1]
            const startsDay = !previous || !isSameDayTimestamp(previous.timestamp, message.timestamp)
            const mine = message.authorId === userId
            return (
              <Fragment key={message.id}>
                {startsDay && (
                  <li className={styles.day}>
                    <time dateTime={toIsoString(message.timestamp)}>{formatDayLabel(message.timestamp)}</time>
                  </li>
                )}
                <MessageBubble
                  message={message}
                  mine={mine}
                  authorName={mine ? 'Vous' : correspondent.nickname}
                  showAuthor={!mine && (startsDay || previous?.authorId !== message.authorId)}
                />
              </Fragment>
            )
          })}
        </ol>
      )
  } else if (isError) {
    content = <ErrorState error={error} onRetry={() => refetch()} retrying={isFetching} />
  } else {
    content = <MessagesSkeleton />
  }

  return (
    <div
      className={styles.messages}
      role="log"
      aria-label={`Messages avec ${correspondent.nickname}`}
      // Focusable so keyboard users can scroll through the history.
      tabIndex={0} // NOSONAR: a scrollable area must be focusable (S6845 does not know it scrolls)
      onScroll={handleScroll}
    >
      {messages && isError && <StaleDataNotice onRetry={() => refetch()} retrying={isFetching} />}
      {content}
      <div ref={endRef} />
    </div>
  )
}
