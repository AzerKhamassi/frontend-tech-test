import { useState } from 'react'
import type { AppProps } from 'next/app'
import { useRouter } from 'next/router'
import { QueryClientProvider } from '@tanstack/react-query'
import { CrashFallback } from '@/components/ErrorBoundary/CrashFallback'
import { ErrorBoundary } from '@/components/ErrorBoundary/ErrorBoundary'
import { createQueryClient } from '@/lib/queryClient'
import '@/styles/globals.css'

export default function App({ Component, pageProps }: AppProps) {
  // One client per browser session, never shared between server requests.
  const [queryClient] = useState(createQueryClient)
  const router = useRouter()

  return (
    <QueryClientProvider client={queryClient}>
      {/* Last safety net. A new key per URL lets the user navigate away from a crash. */}
      <ErrorBoundary key={router.asPath} fallback={() => <CrashFallback onRetry={() => window.location.reload()} />}>
        <Component {...pageProps} />
      </ErrorBoundary>
    </QueryClientProvider>
  )
}
