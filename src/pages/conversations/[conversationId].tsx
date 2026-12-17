import Head from 'next/head'
import Link from 'next/link'
import { useRouter } from 'next/router'
import { ConversationList } from '@/components/ConversationList/ConversationList'
import { EmptyState } from '@/components/EmptyState/EmptyState'
import { MessagingLayout } from '@/components/MessagingLayout/MessagingLayout'
import { parseRouteId } from '@/lib/parseRouteId'

export default function ConversationPage() {
  const router = useRouter()
  const conversationId = parseRouteId(router.query.conversationId)

  let detail = null
  if (router.isReady) {
    detail =
      conversationId === null ? (
        <EmptyState
          title="Conversation introuvable"
          description="Ce lien ne correspond à aucune conversation."
          action={<Link href="/">Retour aux conversations</Link>}
        />
      ) : (
        // The conversation view is built in step 3.
        <EmptyState title={`Conversation n°${conversationId}`} />
      )
  }

  return (
    <>
      <Head>
        <title>Conversation - leboncoin</title>
      </Head>
      <MessagingLayout
        activePane="detail"
        list={<ConversationList selectedId={conversationId ?? undefined} />}
        detail={detail}
      />
    </>
  )
}
