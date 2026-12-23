const API_BASE = '/api'

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    credentials: 'include',
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  })
  const result = await response.json().catch(() => null)

  if (!response.ok) {
    throw new Error(result?.error?.message || `Request failed (${response.status})`)
  }
  return result
}

export function getDashboardSummary() {
  return request('/errors/dashboard/summary')
}

export function getErrors(params = {}) {
  const query = new URLSearchParams(
    Object.entries(params).filter(([, value]) => value !== '' && value !== undefined),
  )
  return request(`/errors${query.size ? `?${query}` : ''}`)
}

export function getError(id) {
  return request(`/errors/${encodeURIComponent(id)}`)
}

export function createError(payload) {
  return request('/errors', { method: 'POST', body: JSON.stringify(payload) })
}

export function updateErrorStatus(id, status) {
  return request(`/errors/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  })
}

export function addDebuggingNote(id, body) {
  return request(`/errors/${encodeURIComponent(id)}/notes`, {
    method: 'POST',
    body: JSON.stringify({ body }),
  })
}

export function updateReproductionSteps(id, reproductionSteps) {
  return request(`/errors/${encodeURIComponent(id)}/reproduction`, {
    method: 'PATCH',
    body: JSON.stringify({ reproductionSteps }),
  })
}

export function getSimilarErrors(id) {
  return request(`/errors/${encodeURIComponent(id)}/similar`)
}

export function confirmRelatedError(id, relatedId) {
  return request(
    `/errors/${encodeURIComponent(id)}/related/${encodeURIComponent(relatedId)}/confirm`,
    { method: 'POST' },
  )
}
