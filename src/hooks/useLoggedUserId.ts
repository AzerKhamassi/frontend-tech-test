import { useSyncExternalStore } from 'react'
import { DEFAULT_USER_ID, readLoggedUserId, subscribeToLoggedUser } from '@/lib/loggedUser'
import type { User } from '@/types/user'

/**
 * The only way components get the logged user.
 * Real authentication would replace this hook without touching the components.
 *
 * The prerendered HTML uses the default user; the user picked with the demo
 * switcher applies right after hydration. All data is fetched in the browser,
 * so nothing user-specific is ever rendered for the wrong user.
 */
export function useLoggedUserId(): User['id'] {
  return useSyncExternalStore(subscribeToLoggedUser, readLoggedUserId, () => DEFAULT_USER_ID)
}
