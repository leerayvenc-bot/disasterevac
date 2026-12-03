import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import AppHeader from './components/AppHeader'
import ErrorBoundary from './components/ErrorBoundary'
import DemoControls from './components/DemoControls'
import { AuthProvider, useAuth } from './hooks/useAuth'
import { LiveProvider } from './hooks/useLive'
import AlertsDashboard from './screens/AlertsDashboard'
import DispatchConsole from './screens/DispatchConsole'
import Login from './screens/Login'
import TeamsRoster from './screens/TeamsRoster'
import './App.css'

const ALLOWED = ['dispatcher', 'admin']

function RequireDispatcher() {
  const { loading, user, profile } = useAuth()
  if (loading) return null
  if (!user || !profile || profile.status !== 'active' || !ALLOWED.includes(profile.role)) {
    return <Navigate to="/login" replace />
  }
  return (
    <LiveProvider>
      <div className="app">
        <AppHeader />
        <main className="app__main"><ErrorBoundary><Outlet /></ErrorBoundary></main>
        <DemoControls />
      </div>
    </LiveProvider>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/app" element={<RequireDispatcher />}>
            <Route index element={<Navigate to="dispatch" replace />} />
            <Route path="dispatch" element={<DispatchConsole />} />
            <Route path="alerts" element={<AlertsDashboard />} />
            <Route path="teams" element={<TeamsRoster />} />
          </Route>
          <Route path="*" element={<Navigate to="/app/dispatch" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
