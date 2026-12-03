import { useSyncExternalStore } from 'react'

// useMediaQuery('(max-width: 767px)') -> true or false, updates when the window resizes
export function useMediaQuery(query) {
  return useSyncExternalStore(
    (callback) => {
      const mql = window.matchMedia(query)
      mql.addEventListener('change', callback)
      return () => mql.removeEventListener('change', callback)
    },
    () => window.matchMedia(query).matches,
    () => false,
  )
}
