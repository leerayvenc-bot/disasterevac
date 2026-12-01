import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { MapPin } from 'lucide-react'
import Button from '../components/Button'
import { useAuth } from '../hooks/useAuth'
import './Login.css'

const ALLOWED = ['dispatcher', 'admin']

function messageFor(error) {
  const code = error?.code || ''
  if (['auth/invalid-credential', 'auth/wrong-password', 'auth/user-not-found', 'auth/invalid-email'].includes(code)) {
    return 'Incorrect email or password.'
  }
  if (code === 'auth/too-many-requests') return 'Too many attempts. Wait a few minutes and try again.'
  if (code === 'auth/network-request-failed') return 'No connection. Check your internet and try again.'
  return 'Could not sign in. Try again.'
}

export default function Login() {
  const { loading, user, profile, signIn, signOut } = useAuth()
  const [email, setEmail] = useState('dispatcher@demo.test')
  const [password, setPassword] = useState('demo1234')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  if (loading) return null
  if (user && profile && profile.status === 'active' && ALLOWED.includes(profile.role)) {
    return <Navigate to="/app/dispatch" replace />
  }

  async function onSubmit(e) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await signIn(email.trim(), password)
    } catch (err) {
      setError(messageFor(err))
    } finally {
      setBusy(false)
    }
  }

  const blocked = user && !(profile && profile.status === 'active' && ALLOWED.includes(profile.role))

  return (
    <main className="login">
      <div className="login__box">
        <div className="login__brand"><MapPin size={28} aria-hidden="true" />DisasterEvac</div>
        <div>
          <h1>Responder sign in</h1>
          <p className="login__lead">For LGU-DRRMO and barangay response teams.</p>
        </div>

        {blocked ? (
          <div className="card login__form">
            <p className="login__error" role="alert">
              This account can’t use the dispatch console. Ask your administrator to check your role and status.
            </p>
            <Button variant="secondary" onClick={signOut}>Sign out</Button>
          </div>
        ) : (
          <form className="card login__form" onSubmit={onSubmit} noValidate>
            {error && <p className="login__error" role="alert">{error}</p>}
            <div className="field">
              <label htmlFor="email">Email</label>
              <input id="email" type="email" autoComplete="email" required value={email}
                onChange={(e) => setEmail(e.target.value)} disabled={busy} />
            </div>
            <div className="field">
              <label htmlFor="password">Password</label>
              <input id="password" type="password" autoComplete="current-password" required value={password}
                onChange={(e) => setPassword(e.target.value)} disabled={busy} />
            </div>
            <Button size="lg" type="submit" loading={busy} disabled={!email || !password}>Sign in</Button>
          </form>
        )}
        <p className="login__note">Need access? Ask your system administrator to set up your account.</p>
      </div>
    </main>
  )
}
