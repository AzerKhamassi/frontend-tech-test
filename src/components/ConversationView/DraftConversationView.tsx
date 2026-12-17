import { useEffect } from 'react'
import Head from 'next/head'
import { useRouter } from 'next/router'
import { EmptyState } from '@/components/EmptyState/EmptyState'
import { ErrorState } from '@/components/ErrorState/ErrorState'
import { getCorrespondent } from '@/domain/conversation'
import { nowInSeconds } from '@/domain/date'
import { useConversations } from '@/hooks/useConversations'
import { useLoggedUserId } from '@/hooks/useLoggedUserId'
import { useStartConversation } from '@/hooks/useStartConversation'
import { useUsers } from '@/hooks/useUsers'
import type { User } from '@/types/user'
import { ConversationNotFound } from './ConversationView'
import { ConversationHeader } from './ConversationHeader'
import { ConversationSkeleton } from './ConversationSkeleton'
import { MessageBubble } from './MessageBubble'
import { MessageComposer } from './MessageComposer'
import styles from './ConversationView.module.css'

interface DraftConversationViewProps {
  recipientId: User['id']
}

/**
 * A conversation that does not exist yet: it is created with its first
 * message. Leaving without writing leaves nothing behind.
 */
export function DraftConversationView({ recipientId }: Readonly<DraftConversationViewProps>) {
  const userId = useLoggedUserId()
  const router = useRouter()
  const users = useUsers()
  const conversations = useConversations(userId)
  const start = useStartConversation(users.data?.find((user) => user.id === userId))

  const existing = conversations.data?.find((c) => getCorrespondent(c, userId).id === recipientId)
  // Already talking to this person (another tab, an old link): open that
  // conversation. Not while starting it, or the draft would vanish mid-send.
  const redirectTo = start.isIdle && existing ? existing.id : null
  useEffect(() => {
    if (redirectTo !== null) void router.replace(`/conversations/${redirectTo}`)
  }, [redirectTo, router])

  const failed = [users, conversations].find((query) => query.isError)
  if (failed) return <ErrorState error={failed.error} onRetry={() => failed.refetch()} retrying={failed.isFetching} />
  if (!users.data || !conversations.data || redirectTo !== null) return <ConversationSkeleton />

  const recipient = users.data.find((user) => user.id === recipientId)
  if (!recipient || recipient.id === userId) return <ConversationNotFound />

  const send = async (body: string) => {
    const { conversation } = await start.mutateAsync({ recipient, body })
    await router.replace(`/conversations/${conversation.id}`)
  }

  // The first message shows at once, like any message, while it is on its way.
  const sending = start.variables && !start.isError ? start.variables.body : null

  return (
    <article className={styles.conversation} aria-labelledby="conversation-title">
      <Head>
        <title>{`${recipient.nickname} - Nouvelle conversation - leboncoin`}</title>
      </Head>
      <ConversationHeader titleId="conversation-title" correspondent={recipient} />
      <div className={styles.messages} role="log" aria-label={`Messages avec ${recipient.nickname}`} tabIndex={0}>
        {sending === null ? (
          <EmptyState title="Nouvelle conversation" description={`Écrivez votre premier message à ${recipient.nickname}.`} />
        ) : (
          <ol className={styles.messageList}>
            <MessageBubble
              message={{ id: -1, conversationId: 0, authorId: userId, body: sending, timestamp: nowInSeconds() }}
              mine
              authorName="Vous"
              showAuthor={false}
            />
          </ol>
        )}
      </div>
      <MessageComposer
        draftKey={`user-${userId}:new-conversation-${recipient.id}`}
        recipientName={recipient.nickname}
        onSend={send}
        sendDisabled={start.isPending}
      />
    </article>
  )
}
