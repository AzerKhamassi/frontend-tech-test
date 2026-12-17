import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createConversation } from '@/api/conversations'
import { queryKeys } from '@/lib/queryKeys'
import type { Conversation } from '@/types/conversation'
import type { User } from '@/types/user'

export function useCreateConversation(sender: User | undefined) {
  const queryClient = useQueryClient()
  const userId = sender?.id ?? 0
  const conversationsKey = queryKeys.conversations(userId)
  const createdKey = queryKeys.createdConversations(userId)

  const addTo = (key: readonly unknown[], conversation: Conversation) =>
    queryClient.setQueryData<Conversation[]>(key, (conversations = []) => [
      ...conversations.filter((c) => c.id !== conversation.id),
      conversation,
    ])

  return useMutation({
    mutationFn: (recipient: User) => {
      if (!sender) throw new Error('The logged user is unknown')
      return createConversation(sender, recipient)
    },
    onSuccess: (conversation) => {
      // Remembered for the whole session (no query observes this key, so it
      // must not be garbage collected) until the server returns it.
      queryClient.setQueryDefaults(createdKey, { gcTime: Infinity })
      addTo(createdKey, conversation)
      // Shown at once: the conversation page opens without waiting for a refetch.
      addTo(conversationsKey, conversation)
      void queryClient.invalidateQueries({ queryKey: conversationsKey })
    },
  })
}
