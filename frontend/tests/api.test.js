import { afterEach, describe, expect, it, vi } from 'vitest'
import { getErrors, updateErrorStatus } from '../src/services/backend/errors.js'
import { getCurrentUser, login } from '../src/services/backend/auth.js'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('API clients', () => {
  it('encodes error search filters and includes session cookies', async () => {
    const fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ data: [], pagination: { total: 0 } }),
    })
    vi.stubGlobal('fetch', fetch)

    await getErrors({ q: 'database timeout', application: 'billing', status: '' })
    expect(fetch).toHaveBeenCalledWith(
      '/api/errors?q=database+timeout&application=billing',
      expect.objectContaining({ credentials: 'include' }),
    )
  })

  it('exposes safe server validation messages', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false,
      status: 400,
      json: async () => ({ error: { message: 'status is not supported' } }),
    }))

    await expect(updateErrorStatus('abc', 'closed')).rejects.toThrow('status is not supported')
  })

  it('treats a missing session as signed out and uses credentialed login', async () => {
    const fetch = vi.fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => ({ error: { message: 'Please log in to continue' } }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ data: { user: { id: '1', name: 'Taylor', role: 'TESTER' } } }),
      })
    vi.stubGlobal('fetch', fetch)

    await expect(getCurrentUser()).resolves.toBeNull()
    await login({ email: 'taylor@example.test', password: 'password123' })

    expect(fetch.mock.calls[1][1]).toEqual(expect.objectContaining({
      credentials: 'include',
      method: 'POST',
    }))
  })
})
