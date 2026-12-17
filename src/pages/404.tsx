import Head from 'next/head'
import Link from 'next/link'
import { EmptyState } from '@/components/EmptyState/EmptyState'

export default function NotFoundPage() {
  return (
    <main style={{ height: '100dvh' }}>
      <Head>
        <title>Page introuvable - leboncoin</title>
      </Head>
      <EmptyState
        titleAs="h1"
        title="Page introuvable"
        description="Cette page n'existe pas ou a été déplacée."
        action={
          <Link href="/" className="text-link">
            Retour aux conversations
          </Link>
        }
      />
    </main>
  )
}
