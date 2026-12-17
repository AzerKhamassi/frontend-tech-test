import { useQuery } from '@tanstack/react-query'
import { getUsers } from '@/api/users'
import { queryKeys } from '@/lib/queryKeys'

/** Users rarely change: cached for 5 minutes. */
export function useUsers({ enabled = true } = {}) {
  return useQuery({
    queryKey: queryKeys.users(),
    queryFn: ({ signal }) => getUsers(signal),
    staleTime: 5 * 60_000,
    enabled,
  })
}
