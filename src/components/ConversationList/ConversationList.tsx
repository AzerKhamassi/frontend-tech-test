import { useConversations } from '@/hooks/useConversations'
import { useLoggedUserId } from '@/hooks/useLoggedUserId'
import type { Conversation } from '@/types/conversation'
import { EmptyState } from '@/components/EmptyState/EmptyState'
import { ErrorState } from '@/components/ErrorState/ErrorState'
import { NewConversationButton } from '@/components/NewConversation/NewConversationButton'
import { LoadingStatus, Skeleton } from '@/components/Skeleton/Skeleton'
import { StaleDataNotice } from '@/components/StaleDataNotice/StaleDataNotice'
import { ConversationListItem } from './ConversationListItem'
import styles from './ConversationList.module.css'

interface ConversationListProps {
  /** The conversation open in the other pane, if any. */
  selectedId?: Conversation['id']
}

export function ConversationList({ selectedId }: ConversationListProps) {
  const userId = useLoggedUserId()
  const { data: conversations, error, isError, isFetching, refetch } = useConversations(userId)

  let content
  // Data already loaded stays visible even if a background refresh fails.
  if (conversations) {
    content =
      conversations.length === 0 ? (
        <EmptyState title="Aucune conversation" description="Vos échanges avec les autres utilisateurs apparaîtront ici." />
      ) : (
        <nav aria-label="Conversations">
          <ul className={styles.list}>
            {conversations.map((conversation) => (
              <ConversationListItem
                key={conversation.id}
                conversation={conversation}
                userId={userId}
                selected={conversation.id === selectedId}
              />
            ))}
          </ul>
        </nav>
      )
  } else if (isError) {
    content = <ErrorState error={error} onRetry={() => refetch()} retrying={isFetching} />
  } else {
    content = <ConversationListSkeleton />
  }

  return (
    <section className={styles.section} aria-labelledby="conversation-list-title">
      <div className={styles.headingRow}>
        <h1 id="conversation-list-title" className={styles.heading}>
          Messages
        </h1>
        <NewConversationButton />
      </div>
      {conversations && isError && <StaleDataNotice onRetry={() => refetch()} retrying={isFetching} />}
      {content}
    </section>
  )
}

function ConversationListSkeleton() {
  return (
    <>
      <LoadingStatus label="Chargement des conversations…" />
      <ul className={styles.list} aria-hidden="true">
        {[60, 45, 70, 50].map((width) => (
          <li key={width} className={styles.skeletonItem}>
            <Skeleton width={44} height={44} round />
            <span className={styles.skeletonLines}>
              <Skeleton width={`${width}%`} height={14} />
              <Skeleton width="30%" height={12} />
            </span>
          </li>
        ))}
      </ul>
    </>
  )
}
