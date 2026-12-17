import Head from 'next/head'
import Link from 'next/link'
import { EmptyState } from '@/components/EmptyState/EmptyState'
import { ErrorState } from '@/components/ErrorState/ErrorState'
import { getCorrespondent } from '@/domain/conversation'
import { useConversations } from '@/hooks/useConversations'
import { useLoggedUserId } from '@/hooks/useLoggedUserId'
import { useSendMessage } from '@/hooks/useSendMessage'
import type { Conversation } from '@/types/conversation'
import { ConversationHeader } from './ConversationHeader'
import { MessageComposer } from './MessageComposer'
import { MessageList } from './MessageList'
import styles from './ConversationView.module.css'

interface ConversationViewProps {
  conversationId: Conversation['id']
}

export function ConversationView({ conversationId }: ConversationViewProps) {
  const userId = useLoggedUserId()
  // Same query as the list pane: React Query shares it, no extra request.
  const { data: conversations, error, isError, isFetching, refetch } = useConversations(userId)
  const { mutateAsync: send } = useSendMessage(conversationId, userId)

  if (!conversations) {
    if (isError) return <ErrorState error={error} onRetry={() => refetch()} retrying={isFetching} />
    return (
      <p role="status" className="visually-hidden">
        Chargement de la conversation…
      </p>
    )
  }

  // Only the user's own conversations are in this list: a conversation of
  // somebody else is "not found", never displayed.
  const conversation = conversations.find((c) => c.id === conversationId)
  if (!conversation) return <ConversationNotFound />

  const correspondent = getCorrespondent(conversation, userId)

  return (
    <article className={styles.conversation} aria-labelledby="conversation-title">
      <Head>
        <title>{`${correspondent.nickname} - Messages - leboncoin`}</title>
      </Head>
      <ConversationHeader titleId="conversation-title" correspondent={correspondent} />
      <MessageList conversationId={conversationId} userId={userId} correspondent={correspondent} />
      <MessageComposer key={conversationId} recipientName={correspondent.nickname} onSend={send} />
    </article>
  )
}

export function ConversationNotFound() {
  return (
    <EmptyState
      title="Conversation introuvable"
      description="Cette conversation n'existe pas ou n'est plus disponible."
      action={
        <Link href="/" className={styles.backToList}>
          Retour aux conversations
        </Link>
      }
    />
  )
}
