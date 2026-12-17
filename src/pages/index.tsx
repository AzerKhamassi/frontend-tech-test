import Head from 'next/head'
import { ConversationList } from '@/components/ConversationList/ConversationList'
import { EmptyState } from '@/components/EmptyState/EmptyState'
import { MessagingLayout } from '@/components/MessagingLayout/MessagingLayout'

export default function ConversationsPage() {
  return (
    <>
      <Head>
        <title>Messages - leboncoin</title>
        <meta key="description" name="description" content="Consultez vos conversations avec les autres utilisateurs de leboncoin." />
      </Head>
      <MessagingLayout
        activePane="list"
        list={<ConversationList />}
        detail={
          <EmptyState
            titleAs="h2"
            title="Sélectionnez une conversation"
            description="Choisissez une conversation dans la liste pour lire et envoyer des messages."
          />
        }
      />
    </>
  )
}
