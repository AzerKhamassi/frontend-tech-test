import { useQuery, useQueryClient } from '@tanstack/react-query'
import { getConversations } from '@/api/conversations'
import { mergeCreatedConversations, sortByMostRecent } from '@/domain/conversation'
import { queryKeys } from '@/lib/queryKeys'
import type { Conversation } from '@/types/conversation'
import type { User } from '@/types/user'

export function useConversations(userId: User['id']) {
  const queryClient = useQueryClient()

  return useQuery({
    queryKey: queryKeys.conversations(userId),
    queryFn: async ({ signal }) => {
      const fromServer = await getConversations(userId, signal)
      const createdKey = queryKeys.createdConversations(userId)
      const created = queryClient.getQueryData<Conversation[]>(createdKey) ?? []
      if (created.length === 0) return fromServer

      // Keep what the user just created until the server returns it too.
      const { conversations, pending } = mergeCreatedConversations(fromServer, created)
      queryClient.setQueryData(createdKey, pending)
      return conversations
    },
    select: sortByMostRecent,
  })
}
