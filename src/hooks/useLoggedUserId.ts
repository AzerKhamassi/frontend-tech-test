import type { User } from '@/types/user'
import { getLoggedUserId } from '@/utils/getLoggedUserId'

/**
 * The only way components get the logged user.
 * Real authentication would replace this hook without touching the components.
 */
export const useLoggedUserId = (): User['id'] => getLoggedUserId()
