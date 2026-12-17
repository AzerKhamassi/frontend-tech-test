import { useQuery } from '@tanstack/react-query'
import { getConversations } from '@/api/conversations'
import { sortByMostRecent } from '@/domain/conversation'
import { queryKeys } from '@/lib/queryKeys'
import type { User } from '@/types/user'

export function useConversations(userId: User['id']) {
  return useQuery({
    queryKey: queryKeys.conversations(userId),
    queryFn: ({ signal }) => getConversations(userId, signal),
    select: sortByMostRecent,
  })
}
