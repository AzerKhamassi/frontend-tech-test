import type { User } from '@/types/user'
import { request } from './httpClient'
import { listOf, userSchema } from './schemas'

export function getUsers(signal?: AbortSignal): Promise<User[]> {
  return request('/users', { schema: listOf(userSchema), signal })
}
