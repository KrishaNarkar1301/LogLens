import { useState } from 'react'
import { useAuth } from '../auth/useAuth.js'

export default function AuthenticatedLayout({ path, navigate, children }) {
  const { user, signOut } = useAuth()
  const [error, setError] = useState('')

  async function logout() {
    setError('')
    try {
      await signOut()
      navigate('/')
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <button className="brand" type="button" onClick={() => navigate('/dashboard')}>
          <span className="brand-mark">L</span>
          <span>LogLens</span>
        </button>
        <nav aria-label="Main navigation">
          <button
            className={path === '/dashboard' ? 'nav-link active' : 'nav-link'}
            type="button"
            onClick={() => navigate('/dashboard')}
          >
            Dashboard
          </button>
          <button
            className={path.startsWith('/errors') ? 'nav-link active' : 'nav-link'}
            type="button"
            onClick={() => navigate('/errors')}
          >
            Errors
          </button>
        </nav>
        <div className="account-controls">
          <span className="account-identity">
            <strong>{user?.name}</strong>
            <span>{user?.role}</span>
          </span>
          <button className="button button-secondary logout-button" type="button" onClick={logout}>
            Log out
          </button>
        </div>
      </header>
      {error && <p className="state-message state-error" role="alert">{error}</p>}
      <main className="main-content">{children}</main>
      <footer className="footer">
        <span>LogLens Error Tracking</span>
        <span>Manual reporting · No automatic collection</span>
      </footer>
    </div>
  )
}
