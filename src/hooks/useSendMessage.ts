import { useMutation, useQueryClient } from '@tanstack/react-query'
import { sendMessage } from '@/api/messages'
import { createTemporaryId, validateMessageBody } from '@/domain/message'
import { nowInSeconds } from '@/domain/date'
import { queryKeys } from '@/lib/queryKeys'
import type { Conversation } from '@/types/conversation'
import type { Message } from '@/types/message'
import type { User } from '@/types/user'

/**
 * Sends a message with an optimistic update: it shows at once, is replaced by
 * the server's version on success, and is removed on failure (the caller
 * gives the text back to the user).
 */
export function useSendMessage(conversationId: Conversation['id'], authorId: User['id']) {
  const queryClient = useQueryClient()
  const messagesKey = queryKeys.messages(conversationId)
  const mutationKey = ['sendMessage', conversationId] as const

  const removeMessage = (id: Message['id']) =>
    queryClient.setQueryData<Message[]>(messagesKey, (messages) => messages?.filter((m) => m.id !== id))

  return useMutation({
    mutationKey,
    // Messages of one conversation are sent one after another: with parallel
    // requests, latency could make the server store them out of order.
    // Each one still shows at once, since onMutate runs before the queue.
    scope: { id: `sendMessage-${conversationId}` },
    mutationFn: (body: string) => {
      // Last line of defence: never send what the form would have refused.
      const validation = validateMessageBody(body)
      if (!validation.valid) throw new Error(`Invalid message: ${validation.reason}`)
      return sendMessage({ conversationId, authorId, body: validation.value })
    },
    onMutate: async (body) => {
      // A refetch landing now would overwrite the optimistic message.
      await queryClient.cancelQueries({ queryKey: messagesKey })
      const temporary: Message = { id: createTemporaryId(), conversationId, authorId, body, timestamp: nowInSeconds() }
      queryClient.setQueryData<Message[]>(messagesKey, (messages = []) => [...messages, temporary])
      return { temporaryId: temporary.id }
    },
    onSuccess: (message, _body, context) => {
      // A refetch may already contain the message: never show it twice.
      queryClient.setQueryData<Message[]>(messagesKey, (messages = []) => [
        ...messages.filter((m) => m.id !== context.temporaryId && m.id !== message.id),
        message,
      ])
      // The server updates the conversation date too; updating the cache moves
      // the conversation to the top of the list without waiting for a refetch.
      queryClient.setQueryData<Conversation[]>(queryKeys.conversations(authorId), (conversations) =>
        conversations?.map((c) => (c.id === conversationId ? { ...c, lastMessageTimestamp: message.timestamp } : c)),
      )
    },
    onError: (_error, _body, context) => {
      if (context) removeMessage(context.temporaryId)
    },
    onSettled: () => {
      // Resync with the server once the last message in flight is done.
      if (queryClient.isMutating({ mutationKey }) === 1) {
        void queryClient.invalidateQueries({ queryKey: messagesKey })
        void queryClient.invalidateQueries({ queryKey: queryKeys.conversations(authorId) })
      }
    },
  })
}
