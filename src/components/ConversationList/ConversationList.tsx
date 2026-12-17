import { useId, useState } from 'react'
import { getCorrespondent } from '@/domain/conversation'
import { matchesSearch } from '@/domain/search'
import { useConversations } from '@/hooks/useConversations'
import { useLoggedUserId } from '@/hooks/useLoggedUserId'
import type { Conversation } from '@/types/conversation'
import type { User } from '@/types/user'
import { EmptyState } from '@/components/EmptyState/EmptyState'
import { ErrorState } from '@/components/ErrorState/ErrorState'
import { NewConversationButton } from '@/components/NewConversation/NewConversationButton'
import { LoadingStatus, Skeleton } from '@/components/Skeleton/Skeleton'
import { StaleDataNotice } from '@/components/StaleDataNotice/StaleDataNotice'
import { UserSwitcher } from '@/components/UserSwitcher/UserSwitcher'
import { ConversationListItem } from './ConversationListItem'
import styles from './ConversationList.module.css'

interface ConversationListProps {
  /** The conversation open in the other pane, if any. */
  selectedId?: Conversation['id']
}

export function ConversationList({ selectedId }: Readonly<ConversationListProps>) {
  const userId = useLoggedUserId()
  const { data: conversations, error, isError, isFetching, refetch } = useConversations(userId)

  let content
  // Data already loaded stays visible even if a background refresh fails.
  if (conversations) {
    content =
      conversations.length === 0 ? (
        <EmptyState title="Aucune conversation" description="Vos échanges avec les autres utilisateurs apparaîtront ici." />
      ) : (
        <SearchableConversations conversations={conversations} userId={userId} selectedId={selectedId} />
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
      <UserSwitcher />
      {conversations && isError && <StaleDataNotice onRetry={() => refetch()} retrying={isFetching} />}
      {content}
    </section>
  )
}

interface SearchableConversationsProps {
  conversations: Conversation[]
  userId: User['id']
  selectedId?: Conversation['id']
}

/** The conversations, filtered by the correspondent's name. */
function SearchableConversations({ conversations, userId, selectedId }: Readonly<SearchableConversationsProps>) {
  const [search, setSearch] = useState('')
  const searchId = useId()

  const query = search.trim()
  const results = conversations.filter((c) => matchesSearch(getCorrespondent(c, userId).nickname, query))

  return (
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
          {searchResultLabel(results.length, query)}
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
}

function searchResultLabel(count: number, query: string): string {
  if (count === 0) return `Aucune conversation avec « ${query} ».`
  if (count === 1) return '1 conversation trouvée'
  return `${count} conversations trouvées`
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
