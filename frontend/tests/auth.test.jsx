import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '../src/auth/AuthContext.jsx'
import LoginPage from '../src/pages/LoginPage.jsx'
import SignupPage from '../src/pages/SignupPage.jsx'
import { getCurrentUser, logout } from '../src/services/auth.js'

beforeEach(() => {
  window.localStorage.clear()
  vi.stubGlobal('fetch', vi.fn())
})

describe('demo authentication pages', () => {
  it.each([
    ['tester@loglens.demo', 'Tester123!', 'TESTER'],
    ['developer@loglens.demo', 'Developer123!', 'DEVELOPER'],
  ])('signs in the %s demo account and redirects to the dashboard', async (email, password, role) => {
    const navigate = vi.fn()
    const user = userEvent.setup()

    render(<AuthProvider><LoginPage navigate={navigate} /></AuthProvider>)
    await user.type(screen.getByLabelText('Email address'), email)
    await user.type(screen.getByLabelText('Password'), password)
    await user.click(screen.getByRole('button', { name: /log in/i }))

    await waitFor(() => expect(navigate).toHaveBeenCalledWith('/dashboard'))
    await expect(getCurrentUser()).resolves.toMatchObject({ email, role })
    expect(screen.getByText('Tester: tester@loglens.demo / Tester123!')).toBeTruthy()
    expect(fetch).not.toHaveBeenCalled()
  })

  it('shows an error for invalid credentials without making a network request', async () => {
    const navigate = vi.fn()
    const user = userEvent.setup()

    render(<AuthProvider><LoginPage navigate={navigate} /></AuthProvider>)
    await user.type(screen.getByLabelText('Email address'), 'unknown@example.test')
    await user.type(screen.getByLabelText('Password'), 'not-the-password')
    await user.click(screen.getByRole('button', { name: /log in/i }))

    expect((await screen.findByRole('alert')).textContent).toContain('Invalid email or password.')
    expect(navigate).not.toHaveBeenCalled()
    expect(fetch).not.toHaveBeenCalled()
  })

  it('validates password confirmation, signs up locally, and keeps the session until logout', async () => {
    const navigate = vi.fn()
    const user = userEvent.setup()

    render(<AuthProvider><SignupPage navigate={navigate} /></AuthProvider>)
    await user.type(screen.getByLabelText('Your name'), 'Riley Demo')
    await user.type(screen.getByLabelText('Email address'), 'riley@example.test')
    await user.type(screen.getByLabelText(/^Password/), 'password123')
    await user.type(screen.getByLabelText('Confirm password'), 'different123')
    await user.selectOptions(screen.getByLabelText('I am joining as'), 'DEVELOPER')
    await user.click(screen.getByRole('button', { name: /create account/i }))

    expect((await screen.findByRole('alert')).textContent).toContain('Passwords do not match.')
    expect(navigate).not.toHaveBeenCalled()

    await user.clear(screen.getByLabelText('Confirm password'))
    await user.type(screen.getByLabelText('Confirm password'), 'password123')
    await user.click(screen.getByRole('button', { name: /create account/i }))

    await waitFor(() => expect(navigate).toHaveBeenCalledWith('/dashboard'))
    await expect(getCurrentUser()).resolves.toMatchObject({
      name: 'Riley Demo',
      email: 'riley@example.test',
      role: 'DEVELOPER',
    })
    expect(fetch).not.toHaveBeenCalled()

    await logout()
    await expect(getCurrentUser()).resolves.toBeNull()
  })
})
