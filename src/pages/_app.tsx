import { useState } from 'react'
import type { AppProps } from 'next/app'
import Head from 'next/head'
import { useRouter } from 'next/router'
import { QueryClientProvider } from '@tanstack/react-query'
import { CrashFallback } from '@/components/ErrorBoundary/CrashFallback'
import { ErrorBoundary } from '@/components/ErrorBoundary/ErrorBoundary'
import { createQueryClient } from '@/lib/queryClient'
import '@/styles/globals.css'

/** Last resort: the whole page crashed, so "Réessayer" reloads it. */
const reloadPage = () => window.location.reload()
const renderPageCrash = () => <CrashFallback onRetry={reloadPage} />

export default function App({ Component, pageProps }: Readonly<AppProps>) {
  // One client per browser session, never shared between server requests.
  const [queryClient] = useState(createQueryClient)
  const router = useRouter()

  return (
    <QueryClientProvider client={queryClient}>
      <Head>
        {/* Default for every page; a page can replace it with the same key. */}
        <meta
          key="description"
          name="description"
          content="Messagerie leboncoin : échangez avec les autres utilisateurs à propos de leurs annonces."
        />
      </Head>
      {/* Last safety net. A new key per URL lets the user navigate away from a crash. */}
      <ErrorBoundary key={router.asPath} fallback={renderPageCrash}>
        <Component {...pageProps} />
      </ErrorBoundary>
    </QueryClientProvider>
  )
}
