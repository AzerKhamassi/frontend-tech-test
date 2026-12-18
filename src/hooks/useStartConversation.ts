import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createConversation } from '@/api/conversations'
import { sendMessage } from '@/api/messages'
import { getCorrespondent } from '@/domain/conversation'
import { validateMessageBody } from '@/domain/message'
import { queryKeys } from '@/lib/queryKeys'
import type { Conversation } from '@/types/conversation'
import type { Message } from '@/types/message'
import type { User } from '@/types/user'

interface StartConversationInput {
  recipient: User
  body: string
}

/**
 * Starts a conversation with its first message: nothing is created until the
 * user actually writes, so no empty conversation is ever left behind.
 *
 * If the conversation is created but the message fails, a retry reuses that
 * conversation instead of creating a second one.
 */
export function useStartConversation(sender: User | undefined) {
  const queryClient = useQueryClient()
  const userId = sender?.id ?? 0
  const conversationsKey = queryKeys.conversations(userId)
  const createdKey = queryKeys.createdConversations(userId)

  const addTo = (key: readonly unknown[], conversation: Conversation) =>
    queryClient.setQueryData<Conversation[]>(key, (conversations = []) => [
      ...conversations.filter((c) => c.id !== conversation.id),
      conversation,
    ])

  const findConversationWith = (recipient: User) =>
    queryClient
      .getQueryData<Conversation[]>(conversationsKey)
      ?.find((c) => getCorrespondent(c, userId).id === recipient.id)

  return useMutation({
    mutationFn: async ({ recipient, body }: StartConversationInput) => {
      if (!sender) throw new Error('The logged user is unknown')
      const validation = validateMessageBody(body)
      if (!validation.valid) throw new Error(`Invalid message: ${validation.reason}`)

      let conversation = findConversationWith(recipient)
      if (!conversation) {
        conversation = await createConversation(sender, recipient)
        // Read-your-writes: remembered for the whole session (no query observes
        // this key, so it must not be garbage collected) until the server
        // returns it, so a lagging server can never hide it.
        queryClient.setQueryDefaults(createdKey, { gcTime: Infinity })
        addTo(createdKey, conversation)
        addTo(conversationsKey, conversation)
      }

      const message = await sendMessage({ conversationId: conversation.id, authorId: sender.id, body: validation.value })
      return { conversation, message }
    },
    onSuccess: ({ conversation, message }) => {
      // The conversation page opens with its message, without waiting for a request.
      queryClient.setQueryData<Message[]>(queryKeys.messages(conversation.id), [message])
      addTo(conversationsKey, { ...conversation, lastMessageTimestamp: message.timestamp })
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: conversationsKey }),
  })
}
