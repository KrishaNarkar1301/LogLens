async function request(path, options = {}) {
  const response = await fetch(`/api/auth${path}`, {
    ...options,
    credentials: 'include',
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  })
  const result = await response.json().catch(() => null)

  if (!response.ok) {
    const error = new Error(result?.error?.message || `Request failed (${response.status})`)
    error.status = response.status
    throw error
  }
  return result
}

export async function getCurrentUser() {
  try {
    const result = await request('/me')
    return result.data.user
  } catch (error) {
    if (error.status === 401) return null
    throw error
  }
}

export async function signup(payload) {
  const result = await request('/signup', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
  return result.data.user
}

export async function login(payload) {
  const result = await request('/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
  return result.data.user
}

export function logout() {
  return request('/logout', { method: 'POST' })
}
