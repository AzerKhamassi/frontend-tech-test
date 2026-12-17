import Head from 'next/head'
import { useRouter } from 'next/router'
import { ConversationList } from '@/components/ConversationList/ConversationList'
import { ConversationNotFound } from '@/components/ConversationView/ConversationView'
import { DraftConversationView } from '@/components/ConversationView/DraftConversationView'
import { CrashFallback } from '@/components/ErrorBoundary/CrashFallback'
import { ErrorBoundary } from '@/components/ErrorBoundary/ErrorBoundary'
import { MessagingLayout } from '@/components/MessagingLayout/MessagingLayout'
import { parseRouteId } from '@/lib/parseRouteId'

/** /conversations/new?with=<userId>: a conversation that starts with its first message. */
export default function NewConversationPage() {
  const router = useRouter()
  const recipientId = parseRouteId(router.query.with)

  let detail = null
  if (router.isReady) {
    detail =
      recipientId === null ? (
        <ConversationNotFound />
      ) : (
        <ErrorBoundary key={recipientId} fallback={(reset) => <CrashFallback onRetry={reset} />}>
          <DraftConversationView recipientId={recipientId} />
        </ErrorBoundary>
      )
  }

  return (
    <>
      <Head>
        <title>Nouvelle conversation - Messages - leboncoin</title>
      </Head>
      <MessagingLayout activePane="detail" list={<ConversationList />} detail={detail} />
    </>
  )
}
