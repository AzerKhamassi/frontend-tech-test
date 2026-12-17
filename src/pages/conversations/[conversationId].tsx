import Head from 'next/head'
import { useRouter } from 'next/router'
import { ConversationList } from '@/components/ConversationList/ConversationList'
import { ConversationNotFound, ConversationView } from '@/components/ConversationView/ConversationView'
import { MessagingLayout } from '@/components/MessagingLayout/MessagingLayout'
import { parseRouteId } from '@/lib/parseRouteId'

export default function ConversationPage() {
  const router = useRouter()
  const conversationId = parseRouteId(router.query.conversationId)

  let detail = null
  // The route param is only known once the router is ready (the page is prerendered).
  if (router.isReady) {
    detail =
      conversationId === null ? (
        <ConversationNotFound />
      ) : (
        // A new key per conversation resets the view (draft, scroll) when switching.
        <ConversationView key={conversationId} conversationId={conversationId} />
      )
  }

  return (
    <>
      <Head>
        <title>Conversation - Messages - leboncoin</title>
      </Head>
      <MessagingLayout
        activePane="detail"
        list={<ConversationList selectedId={conversationId ?? undefined} />}
        detail={detail}
      />
    </>
  )
}
