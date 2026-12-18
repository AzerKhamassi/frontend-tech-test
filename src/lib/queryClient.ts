import { QueryClient } from '@tanstack/react-query'
import { ApiError } from '@/api/httpClient'

const MAX_RETRIES = 2

/** Retry only what can succeed later: the server being down, not a bad request. */
export function shouldRetry(failureCount: number, error: unknown): boolean {
  return failureCount < MAX_RETRIES && error instanceof ApiError && error.isServerUnavailable
}

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: shouldRetry,
        // Exponential backoff: 1 s, then 2 s, capped at 10 s.
        retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 10_000),
        staleTime: 30_000,
      },
      mutations: {
        // Sending a message twice is worse than asking the user to retry.
        retry: false,
      },
    },
  })
}
