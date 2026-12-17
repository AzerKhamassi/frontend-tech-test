import { useConversations } from '@/hooks/useConversations'
import { useLoggedUserId } from '@/hooks/useLoggedUserId'
import type { Conversation } from '@/types/conversation'
import { EmptyState } from '@/components/EmptyState/EmptyState'
import { ErrorState } from '@/components/ErrorState/ErrorState'
import { NewConversationButton } from '@/components/NewConversation/NewConversationButton'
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
      <p role="status" className="visually-hidden">
        Chargement des conversations…
      </p>
      <ul className={styles.list} aria-hidden="true">
        {[0, 1, 2].map((index) => (
          <li key={index} className={styles.skeletonItem}>
            <span className={styles.skeletonAvatar} />
            <span className={styles.skeletonLines}>
              <span className={styles.skeletonLine} />
              <span className={styles.skeletonLineShort} />
            </span>
          </li>
        ))}
      </ul>
    </>
  )
}
