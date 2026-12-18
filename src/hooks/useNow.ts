import { useSyncExternalStore } from 'react'

/** Relative dates ("il y a 5 min") stay correct to within this delay. */
const TICK_MS = 30_000

// One shared clock for the whole page: a single timer, however many dates are shown.
let now = new Date()
const listeners = new Set<() => void>()
let timer: ReturnType<typeof setInterval> | undefined

function subscribe(listener: () => void) {
  listeners.add(listener)
  if (listeners.size === 1) {
    now = new Date()
    timer = setInterval(() => {
      now = new Date()
      for (const notify of listeners) notify()
    }, TICK_MS)
  }
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0) clearInterval(timer)
  }
}

const getNow = () => now

/** The current time, refreshed every 30 seconds, for dates relative to now. */
export function useNow(): Date {
  return useSyncExternalStore(subscribe, getNow, getNow)
}
