import type { z } from 'zod'
import type { userSchema } from '@/api/schemas'

/** A user as the UI sees it. The API's auth token is never kept on the client. */
export type User = z.infer<typeof userSchema>
