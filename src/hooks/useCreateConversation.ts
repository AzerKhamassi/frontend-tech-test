import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createConversation } from '@/api/conversations'
import { queryKeys } from '@/lib/queryKeys'
import type { Conversation } from '@/types/conversation'
import type { User } from '@/types/user'

export function useCreateConversation(sender: User | undefined) {
  const queryClient = useQueryClient()
  const conversationsKey = queryKeys.conversations(sender?.id ?? 0)

  return useMutation({
    mutationFn: (recipient: User) => {
      if (!sender) throw new Error('The logged user is unknown')
      return createConversation(sender, recipient)
    },
    onSuccess: (conversation) => {
      // Add it at once so the conversation page can open it without waiting for a refetch.
      queryClient.setQueryData<Conversation[]>(conversationsKey, (conversations = []) => [
        ...conversations.filter((c) => c.id !== conversation.id),
        conversation,
      ])
      void queryClient.invalidateQueries({ queryKey: conversationsKey })
    },
  })
}
