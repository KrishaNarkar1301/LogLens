import { useEffect, useMemo, useState } from 'react'
import * as authService from '../services/auth.js'
import { AuthContext } from './context.js'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    authService.getCurrentUser()
      .then((currentUser) => {
        if (active) setUser(currentUser)
      })
      .catch((requestError) => {
        if (active) setError(requestError.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  async function signIn(credentials) {
    setError('')
    const signedInUser = await authService.login(credentials)
    setUser(signedInUser)
    return signedInUser
  }

  async function signUp(account) {
    setError('')
    const signedInUser = await authService.signup(account)
    setUser(signedInUser)
    return signedInUser
  }

  async function signOut() {
    await authService.logout()
    setUser(null)
  }

  const value = useMemo(
    () => ({ user, loading, error, signIn, signUp, signOut }),
    [user, loading, error],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
