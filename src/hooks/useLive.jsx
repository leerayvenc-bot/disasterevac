import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { subscribeAlerts, subscribeTeams } from '../data/service'

const LiveContext = createContext(null)

// One set of Firestore listeners shared by every dashboard screen.
export function LiveProvider({ children }) {
  const [alerts, setAlerts] = useState(null)
  const [teams, setTeams] = useState(null)
  const [error, setError] = useState(null)
  const [online, setOnline] = useState(navigator.onLine)

  useEffect(() => {
    const stopAlerts = subscribeAlerts(setAlerts, setError)
    const stopTeams = subscribeTeams(setTeams, setError)
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      stopAlerts()
      stopTeams()
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  }, [])

  const value = useMemo(() => {
    let status = 'loading'
    if (error) status = 'error'
    else if (!online) status = 'offline'
    else if (alerts && teams) status = 'ready'
    return { status, error, alerts: alerts || [], teams: teams || [] }
  }, [alerts, teams, error, online])

  return <LiveContext.Provider value={value}>{children}</LiveContext.Provider>
}

export function useLive() {
  return useContext(LiveContext)
}
