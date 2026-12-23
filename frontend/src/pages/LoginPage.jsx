import { useState } from 'react'
import { useAuth } from '../auth/useAuth.js'
import { isDemoMode } from '../services/auth.js'

export default function LoginPage({ navigate }) {
  const { signIn } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await signIn({ email, password })
      navigate('/dashboard')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-decoration auth-decoration-one" />
      <div className="auth-decoration auth-decoration-two" />
      <button className="brand auth-brand" type="button" onClick={() => navigate('/')}>
        <span className="brand-mark">L</span><span>LogLens</span>
      </button>
      <section className="auth-card">
        <span className="auth-icon">↗</span>
        <p className="section-kicker">WELCOME BACK</p>
        <h1>Log in to LogLens</h1>
        <p className="auth-subtitle">Pick up where your team left off.</p>
        {isDemoMode && (
          <aside className="demo-credentials" aria-label="Demo login credentials">
            <strong>Demo accounts</strong>
            <span>Tester: tester@loglens.demo / Tester123!</span>
            <span>Developer: developer@loglens.demo / Developer123!</span>
            <small>Demo-only access. Accounts and sessions are stored in this browser.</small>
          </aside>
        )}
        <form className="auth-form" onSubmit={submit}>
          <label className="form-field"><span>Email address</span><input type="email" autoComplete="email" required maxLength="254" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@company.com" /></label>
          <label className="form-field"><span>Password</span><input type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Your password" /></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button button-primary auth-submit" type="submit" disabled={submitting}>{submitting ? 'Logging in…' : 'Log in'} <span aria-hidden="true">→</span></button>
        </form>
        <p className="auth-switch">New to LogLens? <button type="button" onClick={() => navigate('/signup')}>Create an account</button></p>
      </section>
      <p className="auth-footnote">Track it clearly. Fix it together.</p>
    </main>
  )
}
