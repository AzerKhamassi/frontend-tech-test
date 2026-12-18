import type { z } from 'zod'
import type { messageSchema } from '@/api/schemas'

export type Message = z.infer<typeof messageSchema>
