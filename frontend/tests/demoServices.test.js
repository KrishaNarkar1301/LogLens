import { beforeEach, describe, expect, it, vi } from 'vitest'
import { login, signup, getCurrentUser, logout } from '../src/services/demo/auth.js'
import {
  addDebuggingNote,
  confirmRelatedError,
  createError,
  getDashboardSummary,
  getError,
  getErrors,
  getSimilarErrors,
  updateErrorStatus,
  updateReproductionSteps,
} from '../src/services/demo/errors.js'
import { getErrors as getDefaultProviderErrors } from '../src/services/errors.js'

beforeEach(() => {
  window.localStorage.clear()
})

describe('local demo services', () => {
  it('creates local accounts, restores the session, and logs out', async () => {
    const createdUser = await signup({
      name: 'Casey Tester',
      email: 'CASEY@example.test',
      password: 'a-demo-password',
      role: 'TESTER',
    })

    expect(createdUser).toMatchObject({
      name: 'Casey Tester',
      email: 'casey@example.test',
      role: 'TESTER',
    })
    await expect(login({ email: 'casey@example.test', password: 'a-demo-password' }))
      .resolves.toMatchObject({ id: createdUser.id })
    await expect(getCurrentUser()).resolves.toMatchObject({ id: createdUser.id })
    expect(window.localStorage.getItem('loglens.demo.accounts.v1')).not.toContain('a-demo-password')

    await logout()
    await expect(getCurrentUser()).resolves.toBeNull()
  })

  it('provides persistent seed reports and matching dashboard totals', async () => {
    const summary = await getDashboardSummary()
    const result = await getErrors({ application: 'checkout', severity: 'high' })
    const fetch = vi.fn()
    vi.stubGlobal('fetch', fetch)
    const facadeResult = await getDefaultProviderErrors({ limit: 1 })

    expect(summary.data).toEqual({
      total: 6,
      open: 3,
      inProgress: 1,
      resolved: 2,
      critical: 1,
    })
    expect(result.data).toHaveLength(1)
    expect(result.data[0].title).toContain('gateway request timeout')
    expect(result.pagination).toMatchObject({ total: 1, page: 1 })
    expect(facadeResult.data).toHaveLength(1)
    expect(fetch).not.toHaveBeenCalled()
  })

  it('supports report creation, details, status, notes, reproduction, and explicit relations', async () => {
    const created = await createError({
      title: 'Checkout gateway timeout when charging card',
      description: 'Payment gateway timeout after charging the card in checkout.',
      application: 'Checkout',
      module: 'Payments',
      severity: 'high',
    })
    await updateErrorStatus(created.data._id, 'in_progress')
    await addDebuggingNote(created.data._id, 'Inspecting the gateway retry configuration.')
    await updateReproductionSteps(created.data._id, 'Submit a card payment.')

    const detail = await getError(created.data._id)
    expect(detail.data).toMatchObject({
      status: 'in_progress',
      reproductionSteps: 'Submit a card payment.',
    })
    expect(detail.data.debuggingNotes).toHaveLength(1)

    const suggestions = await getSimilarErrors(created.data._id)
    expect(suggestions.data.some(({ report }) => report._id === 'demo-error-1')).toBe(true)
    expect(suggestions.limitation).toMatch(/Differently worded reports/)

    await confirmRelatedError(created.data._id, 'demo-error-1')
    const related = await getError(created.data._id)
    expect(related.data.relatedErrors.map(({ _id }) => _id)).toContain('demo-error-1')
    expect((await getErrors({ q: created.data.title })).pagination.total).toBe(1)
    expect((await getSimilarErrors(created.data._id)).data.some(
      ({ report }) => report._id === 'demo-error-1',
    )).toBe(false)
  })
})
