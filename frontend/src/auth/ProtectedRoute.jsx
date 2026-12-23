import { useEffect } from 'react'
import { useAuth } from './useAuth.js'
import { LoadingState } from '../components/LoadState.jsx'

export default function ProtectedRoute({ children, navigate }) {
  const { user, loading, error } = useAuth()

  useEffect(() => {
    if (!loading && !user && !error) navigate('/login')
  }, [loading, user, error, navigate])

  if (loading) {
    return <LoadingState label="Checking your session…" />
  }
  if (!user) {
    if (error) {
      return <p className="state-message state-error" role="alert">{error}</p>
    }
    return <LoadingState label="Redirecting to login…" />
  }
  return children
}
