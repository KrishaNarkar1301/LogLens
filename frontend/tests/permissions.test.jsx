import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import ErrorDetailPage from '../src/pages/ErrorDetailPage.jsx'

vi.mock('../src/services/errors.js', () => ({
  addDebuggingNote: vi.fn(),
  confirmRelatedError: vi.fn(),
  getError: vi.fn(async () => ({
    data: {
      _id: 'error-1',
      title: 'Request failed',
      description: 'The request could not be completed.',
      application: 'checkout',
      module: 'payments',
      severity: 'high',
      status: 'open',
      occurredAt: '2026-01-01T00:00:00.000Z',
      createdAt: '2026-01-01T00:00:00.000Z',
      stackTrace: 'Error: failed',
      debuggingNotes: [],
      reproductionSteps: 'Open checkout and submit.',
      relatedErrors: [],
    },
  })),
  getSimilarErrors: vi.fn(async () => ({
    data: [],
    limitation: 'Text suggestions are approximate.',
  })),
  updateErrorStatus: vi.fn(),
  updateReproductionSteps: vi.fn(),
}))

describe('role-aware report controls', () => {
  it('shows tester reproduction editing but not developer triage controls', async () => {
    render(<ErrorDetailPage errorId="error-1" role="TESTER" navigate={vi.fn()} />)

    expect(await screen.findByText('Request failed')).toBeTruthy()
    expect(screen.getByPlaceholderText('Describe the steps that reproduce this issue…')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Save steps' })).toBeTruthy()
    expect(screen.queryByLabelText('Status')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Add note' })).toBeNull()
    expect(screen.queryByText('Possibly related')).toBeNull()
  })

  it('shows developer status, notes, and similarity sections', async () => {
    render(<ErrorDetailPage errorId="error-1" role="DEVELOPER" navigate={vi.fn()} />)

    expect(await screen.findByLabelText('Status')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Add note' })).toBeTruthy()
    expect(screen.getByText('Possibly related')).toBeTruthy()
    expect(screen.getByText('Confirmed related')).toBeTruthy()
  })
})
