import { useState } from 'react'
import { useAuth } from '../auth/useAuth.js'

export default function SignupPage({ navigate }) {
  const { signUp } = useAuth()
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'TESTER',
  })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  async function submit(event) {
    event.preventDefault()
    setError('')
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.')
      return
    }
    setSubmitting(true)
    try {
      const account = {
        name: form.name,
        email: form.email,
        password: form.password,
        role: form.role,
      }
      await signUp(account)
      navigate('/dashboard')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="auth-page signup-page">
      <div className="auth-decoration auth-decoration-one" />
      <div className="auth-decoration auth-decoration-two" />
      <button className="brand auth-brand" type="button" onClick={() => navigate('/')}>
        <span className="brand-mark">L</span><span>LogLens</span>
      </button>
      <section className="auth-card signup-card">
        <span className="auth-icon">✦</span>
        <p className="section-kicker">GET STARTED</p>
        <h1>Create your account</h1>
        <p className="auth-subtitle">Bring clearer context to your next issue.</p>
        <form className="auth-form" onSubmit={submit}>
          <label className="form-field"><span>Your name</span><input autoComplete="name" required maxLength="100" value={form.name} onChange={(event) => update('name', event.target.value)} placeholder="Alex Morgan" /></label>
          <label className="form-field"><span>Email address</span><input type="email" autoComplete="email" required maxLength="254" value={form.email} onChange={(event) => update('email', event.target.value)} placeholder="you@company.com" /></label>
          <label className="form-field"><span>Password <small>At least 8 characters</small></span><input type="password" autoComplete="new-password" required minLength="8" maxLength="72" value={form.password} onChange={(event) => update('password', event.target.value)} placeholder="Create a password" /></label>
          <label className="form-field"><span>Confirm password</span><input type="password" autoComplete="new-password" required maxLength="72" value={form.confirmPassword} onChange={(event) => update('confirmPassword', event.target.value)} placeholder="Enter your password again" /></label>
          <label className="form-field"><span>I am joining as</span><select value={form.role} onChange={(event) => update('role', event.target.value)}><option value="TESTER">Tester</option><option value="DEVELOPER">Developer</option></select></label>
          <div className="demo-role-warning" role="note"><strong>Demo-only account</strong><span>Accounts and role choices are saved in this browser and are not secure authentication. Anyone can choose Developer in this demo; production apps should require an invitation or administrator approval.</span></div>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button button-primary auth-submit" type="submit" disabled={submitting}>{submitting ? 'Creating account…' : 'Create account'} <span aria-hidden="true">→</span></button>
        </form>
        <p className="auth-switch">Already have an account? <button type="button" onClick={() => navigate('/login')}>Log in</button></p>
      </section>
      <p className="auth-footnote">One shared demo workspace for all accounts.</p>
    </main>
  )
}
