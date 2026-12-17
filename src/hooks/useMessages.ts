import { useQuery } from '@tanstack/react-query'
import { getMessages } from '@/api/messages'
import { sortChronologically } from '@/domain/message'
import { queryKeys } from '@/lib/queryKeys'
import type { Conversation } from '@/types/conversation'

/** How often an open conversation checks for new messages (only while the tab is visible). */
const POLLING_INTERVAL_MS = 10_000

export function useMessages(conversationId: Conversation['id']) {
  return useQuery({
    queryKey: queryKeys.messages(conversationId),
    queryFn: ({ signal }) => getMessages(conversationId, signal),
    select: sortChronologically,
    refetchInterval: POLLING_INTERVAL_MS,
  })
}
