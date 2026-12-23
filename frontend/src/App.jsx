import { useCallback, useEffect, useSyncExternalStore } from 'react'
import { AuthProvider } from './auth/AuthContext.jsx'
import { useAuth } from './auth/useAuth.js'
import ProtectedRoute from './auth/ProtectedRoute.jsx'
import AuthenticatedLayout from './components/AuthenticatedLayout.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import ErrorDetailPage from './pages/ErrorDetailPage.jsx'
import ErrorsPage from './pages/ErrorsPage.jsx'
import LandingPage from './pages/LandingPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import SignupPage from './pages/SignupPage.jsx'
import './App.css'

function subscribeToPath(callback) {
  window.addEventListener('popstate', callback)
  return () => window.removeEventListener('popstate', callback)
}

function getPath() {
  return window.location.pathname
}

function Application() {
  const path = useSyncExternalStore(subscribeToPath, getPath, () => '/')
  const { user, loading } = useAuth()

  const navigate = useCallback((nextPath) => {
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath)
      window.dispatchEvent(new PopStateEvent('popstate'))
    }
    window.scrollTo(0, 0)
  }, [])

  useEffect(() => {
    if (!loading && user && ['/login', '/signup'].includes(path)) {
      navigate('/dashboard')
    }
  }, [loading, user, path, navigate])

  if (path === '/') {
    return <LandingPage navigate={navigate} />
  }
  if (path === '/login') {
    return <LoginPage navigate={navigate} />
  }
  if (path === '/signup') {
    return <SignupPage navigate={navigate} />
  }

  const errorMatch = path.match(/^\/errors\/([^/]+)$/)
  const page = errorMatch
    ? <ErrorDetailPage key={errorMatch[1]} errorId={errorMatch[1]} navigate={navigate} role={user?.role} />
    : path === '/errors'
      ? <ErrorsPage navigate={navigate} role={user?.role} />
      : <DashboardPage navigate={navigate} />

  return (
    <ProtectedRoute navigate={navigate}>
      <AuthenticatedLayout path={path} navigate={navigate}>
        {page}
      </AuthenticatedLayout>
    </ProtectedRoute>
  )
}

function App() {
  return (
    <AuthProvider>
      <Application />
    </AuthProvider>
  )
}

export default App
