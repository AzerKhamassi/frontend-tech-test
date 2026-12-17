import { useId, useState } from 'react'
import { getCorrespondent } from '@/domain/conversation'
import { matchesSearch } from '@/domain/search'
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
  const [search, setSearch] = useState('')
  const searchId = useId()

  const query = search.trim()
  const results = conversations?.filter((c) => matchesSearch(getCorrespondent(c, userId).nickname, query))

  let content
  // Data already loaded stays visible even if a background refresh fails.
  if (conversations && results) {
    content =
      conversations.length === 0 ? (
        <EmptyState title="Aucune conversation" description="Vos échanges avec les autres utilisateurs apparaîtront ici." />
      ) : (
        <>
          <label className="visually-hidden" htmlFor={searchId}>
            Rechercher une conversation
          </label>
          <input
            id={searchId}
            className={styles.search}
            type="search"
            placeholder="Rechercher une conversation…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            // Escape clears the search, as in the native search fields of most browsers.
            onKeyDown={(event) => event.key === 'Escape' && setSearch('')}
            maxLength={100}
            autoComplete="off"
          />
          {/* Screen readers hear how many conversations match; sighted users see the list. */}
          {query && (
            <p role="status" className={results.length > 0 ? 'visually-hidden' : styles.noResults}>
              {results.length === 0
                ? `Aucune conversation avec « ${query} ».`
                : `${results.length} conversation${results.length > 1 ? 's' : ''} trouvée${results.length > 1 ? 's' : ''}`}
            </p>
          )}
          {results.length > 0 && (
            <nav aria-label="Conversations">
              <ul className={styles.list}>
                {results.map((conversation) => (
                  <ConversationListItem
                    key={conversation.id}
                    conversation={conversation}
                    userId={userId}
                    selected={conversation.id === selectedId}
                  />
                ))}
              </ul>
            </nav>
          )}
        </>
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
