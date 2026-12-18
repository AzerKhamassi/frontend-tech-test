import Link from 'next/link'
import { Avatar } from '@/components/Avatar/Avatar'
import { getCorrespondent } from '@/domain/conversation'
import { formatConversationDate, formatLongDateTime, toIsoString } from '@/domain/date'
import { usePrefetchMessages } from '@/hooks/useMessages'
import { useNow } from '@/hooks/useNow'
import type { Conversation } from '@/types/conversation'
import type { User } from '@/types/user'
import styles from './ConversationList.module.css'

interface ConversationListItemProps {
  conversation: Conversation
  userId: User['id']
  selected: boolean
}

export function ConversationListItem({ conversation, userId, selected }: Readonly<ConversationListItemProps>) {
  const correspondent = getCorrespondent(conversation, userId)
  const { lastMessageTimestamp } = conversation
  const now = useNow()
  const prefetchMessages = usePrefetchMessages()
  const prefetch = () => prefetchMessages(conversation.id)

  return (
    <li>
      <Link
        href={`/conversations/${conversation.id}`}
        className={styles.item}
        aria-current={selected ? 'page' : undefined}
        // Intent to open: start loading the messages before the click.
        onMouseEnter={prefetch}
        onFocus={prefetch}
      >
        <Avatar name={correspondent.nickname} />
        <span className={styles.text}>
          <span className={styles.name}>{correspondent.nickname}</span>
          <time
            className={styles.date}
            dateTime={toIsoString(lastMessageTimestamp)}
            title={formatLongDateTime(lastMessageTimestamp)}
          >
            {formatConversationDate(lastMessageTimestamp, now)}
          </time>
        </span>
      </Link>
    </li>
  )
}
