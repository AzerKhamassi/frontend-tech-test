import { useState } from 'react'
import { useRouter } from 'next/router'
import { Avatar } from '@/components/Avatar/Avatar'
import { ErrorState } from '@/components/ErrorState/ErrorState'
import { LoadingStatus, Skeleton } from '@/components/Skeleton/Skeleton'
import { getCorrespondent } from '@/domain/conversation'
import { useConversations } from '@/hooks/useConversations'
import { useCreateConversation } from '@/hooks/useCreateConversation'
import { useLoggedUserId } from '@/hooks/useLoggedUserId'
import { useUsers } from '@/hooks/useUsers'
import type { Conversation } from '@/types/conversation'
import type { User } from '@/types/user'
import styles from './NewConversation.module.css'

interface NewConversationPickerProps {
  titleId: string
  onClose: () => void
}

export function NewConversationPicker({ titleId, onClose }: NewConversationPickerProps) {
  const userId = useLoggedUserId()
  const router = useRouter()
  const users = useUsers()
  const conversations = useConversations(userId)
  const me = users.data?.find((user) => user.id === userId)
  const create = useCreateConversation(me)
  const [search, setSearch] = useState('')

  const open = (conversationId: Conversation['id']) => {
    onClose()
    void router.push(`/conversations/${conversationId}`)
  }

  // Never create a duplicate: someone already in a conversation opens it instead.
  const existing = new Map(conversations.data?.map((c) => [getCorrespondent(c, userId).id, c.id]))

  const choose = (user: User) => {
    const conversationId = existing.get(user.id)
    if (conversationId !== undefined) return open(conversationId)
    create.mutate(user, { onSuccess: (conversation) => open(conversation.id) })
  }

  const query = search.trim().toLocaleLowerCase('fr')
  const candidates = (users.data ?? [])
    .filter((user) => user.id !== userId && user.nickname.toLocaleLowerCase('fr').includes(query))
    .sort((a, b) => a.nickname.localeCompare(b.nickname, 'fr'))

  let content
  const failed = users.isError ? users : conversations.isError ? conversations : null
  if (failed) {
    content = <ErrorState error={failed.error} onRetry={() => failed.refetch()} retrying={failed.isFetching} />
  } else if (!users.data || !conversations.data) {
    content = (
      <>
        <LoadingStatus label="Chargement des utilisateurs…" />
        <ul className={styles.users} aria-hidden="true">
          {[45, 60, 40, 55].map((width) => (
            <li key={width} className={styles.userSkeleton}>
              <Skeleton width={44} height={44} round />
              <span className={styles.userText}>
                <Skeleton width={`${width}%`} height={14} />
                <Skeleton width="70%" height={11} />
              </span>
            </li>
          ))}
        </ul>
      </>
    )
  } else if (candidates.length === 0) {
    content = <p className={styles.message}>{query ? 'Aucun utilisateur ne correspond.' : 'Aucun autre utilisateur.'}</p>
  } else {
    content = (
      <ul className={styles.users}>
        {candidates.map((user) => {
          const creating = create.isPending && create.variables?.id === user.id
          return (
            <li key={user.id}>
              <button type="button" className={styles.user} onClick={() => choose(user)} disabled={create.isPending}>
                <Avatar name={user.nickname} />
                <span className={styles.userText}>
                  <span className={styles.nickname}>{user.nickname}</span>
                  <span className={styles.hint}>
                    {creating ? 'Création…' : existing.has(user.id) ? 'Ouvrir la conversation' : 'Démarrer une conversation'}
                  </span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    )
  }

  return (
    <div className={styles.picker}>
      <header className={styles.header}>
        <h2 id={titleId} className={styles.title}>
          Nouvelle conversation
        </h2>
        <button type="button" className={styles.close} onClick={onClose} aria-label="Fermer">
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
      </header>
      <label className="visually-hidden" htmlFor="user-search">
        Rechercher un utilisateur
      </label>
      <input
        id="user-search"
        className={styles.search}
        type="search"
        placeholder="Rechercher un utilisateur…"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        maxLength={100}
        autoComplete="off"
      />
      {create.isError && (
        <p role="alert" className={styles.error}>
          La conversation n&apos;a pas pu être créée. Réessayez.
        </p>
      )}
      {content}
    </div>
  )
}
