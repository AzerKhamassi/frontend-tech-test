import { queryOptions, useQuery, useQueryClient } from '@tanstack/react-query'
import { getMessages } from '@/api/messages'
import { sortChronologically } from '@/domain/message'
import { queryKeys } from '@/lib/queryKeys'
import type { Conversation } from '@/types/conversation'

/** How often an open conversation checks for new messages (only while the tab is visible). */
const POLLING_INTERVAL_MS = 10_000

/** Shared by the query and the prefetch, so both always fetch the same way. */
const messagesQuery = (conversationId: Conversation['id']) =>
  queryOptions({
    queryKey: queryKeys.messages(conversationId),
    queryFn: ({ signal }) => getMessages(conversationId, signal),
  })

export function useMessages(conversationId: Conversation['id']) {
  return useQuery({
    ...messagesQuery(conversationId),
    select: sortChronologically,
    refetchInterval: POLLING_INTERVAL_MS,
  })
}

/**
 * Loads a conversation's messages before it is opened (on hover or focus),
 * so it usually opens instantly. Does nothing if they are already fresh.
 */
export function usePrefetchMessages() {
  const queryClient = useQueryClient()
  return (conversationId: Conversation['id']) => {
    // A failed prefetch is harmless: opening the conversation fetches (and retries) anyway.
    queryClient.query({ ...messagesQuery(conversationId), staleTime: 10_000 }).catch(() => undefined)
  }
}
