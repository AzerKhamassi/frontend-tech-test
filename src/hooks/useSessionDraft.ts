import { useEffect, useState } from 'react'

const PREFIX = 'message-draft:'

/**
 * A text kept in sessionStorage under `key`: an unsent message survives
 * switching conversations or reloading the page.
 *
 * sessionStorage rather than localStorage: drafts are private and stay in
 * this tab only, gone once it is closed (shared computers).
 * Storage can be unavailable (private mode, quota): the draft then simply
 * lives in memory, as before.
 */
export function useSessionDraft(key: string) {
  const storageKey = PREFIX + key
  // Read once, on mount. The composer only renders in the browser, once the
  // conversation is loaded, so this never runs during server rendering.
  const [draft, setDraft] = useState(() => readDraft(storageKey))

  useEffect(() => {
    try {
      if (draft.trim()) sessionStorage.setItem(storageKey, draft)
      else sessionStorage.removeItem(storageKey)
    } catch {
      // Storage unavailable: keep the draft in memory only.
    }
  }, [storageKey, draft])

  return [draft, setDraft] as const
}

function readDraft(storageKey: string): string {
  try {
    return typeof window === 'undefined' ? '' : (sessionStorage.getItem(storageKey) ?? '')
  } catch {
    return ''
  }
}
