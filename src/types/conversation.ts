import type { z } from 'zod'
import type { conversationSchema } from '@/api/schemas'

export type Conversation = z.infer<typeof conversationSchema>
