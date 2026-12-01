import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { signIn, signOutUser, subscribeAuth } from '../data/service'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [state, setState] = useState({ loading: true, user: null, profile: null })

  useEffect(
    () => subscribeAuth((profile) => setState({ loading: false, user: profile ? { uid: profile.id } : null, profile })),
    [],
  )

  const value = useMemo(() => ({ ...state, signIn, signOut: signOutUser }), [state])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}
