import type { User } from '@/types/user'
import { getLoggedUserId } from '@/utils/getLoggedUserId'

/**
 * Who the app acts as. There is no authentication in this exercise: by default
 * it is the starter's user (getLoggedUserId), and the demo user switcher can
 * pick another one to try the app from both sides of a conversation.
 * Kept in localStorage and synced between tabs.
 *
 * With real authentication, this module would read the session instead, and
 * the switcher would go away: components only use the useLoggedUserId hook.
 */
export const DEFAULT_USER_ID: User['id'] = getLoggedUserId()

const STORAGE_KEY = 'demo-logged-user-id'
const CHANGE_EVENT = 'loggeduserchange'

export function readLoggedUserId(): User['id'] {
  try {
    const saved = Number(window.localStorage.getItem(STORAGE_KEY))
    return Number.isSafeInteger(saved) && saved > 0 ? saved : DEFAULT_USER_ID
  } catch {
    return DEFAULT_USER_ID
  }
}

export function setLoggedUserId(userId: User['id']) {
  try {
    if (userId === DEFAULT_USER_ID) window.localStorage.removeItem(STORAGE_KEY)
    else window.localStorage.setItem(STORAGE_KEY, String(userId))
  } catch {
    // Storage unavailable: the choice still applies until the page is reloaded.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

/** Notifies changes from this tab and from other tabs. */
export function subscribeToLoggedUser(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) onChange()
  }
  window.addEventListener(CHANGE_EVENT, onChange)
  window.addEventListener('storage', onStorage)
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange)
    window.removeEventListener('storage', onStorage)
  }
}
