import { useSyncExternalStore } from 'react'

// One shared 1-second ticker for the whole app (not one interval per row).
let now = Date.now()
let timer = null
const subscribers = new Set()

function subscribe(callback) {
  subscribers.add(callback)
  if (!timer) {
    now = Date.now()
    timer = setInterval(() => {
      now = Date.now()
      subscribers.forEach((fn) => fn())
    }, 1000)
  }
  return () => {
    subscribers.delete(callback)
    if (subscribers.size === 0) {
      clearInterval(timer)
      timer = null
    }
  }
}

export function useNow() {
  return useSyncExternalStore(subscribe, () => now)
}
