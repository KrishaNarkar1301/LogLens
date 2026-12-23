export const STORAGE_KEYS = {
  accounts: 'loglens.demo.accounts.v1',
  session: 'loglens.demo.session.v1',
  errors: 'loglens.demo.errors.v1',
  relations: 'loglens.demo.relations.v1',
}

function storage() {
  try {
    return window.localStorage
  } catch {
    throw new Error('Browser storage is unavailable. Enable local storage to use demo mode.')
  }
}

export function readStored(key, fallback) {
  const value = storage().getItem(key)
  if (value === null) return fallback
  try {
    return JSON.parse(value)
  } catch {
    throw new Error('Saved demo data could not be read. Clear LogLens demo data and reload.')
  }
}

export function writeStored(key, value) {
  try {
    storage().setItem(key, JSON.stringify(value))
  } catch (error) {
    if (error instanceof Error && error.name === 'QuotaExceededError') {
      throw new Error('Browser storage is full. Clear some LogLens demo data and try again.', { cause: error })
    }
    throw error
  }
}

export function createId(prefix) {
  const randomId = globalThis.crypto?.randomUUID?.()
  return randomId ? `${prefix}-${randomId}` : `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function makeSeedReports() {
  const now = Date.now()
  const hoursAgo = (hours) => new Date(now - hours * 60 * 60 * 1000).toISOString()
  return [
    {
      _id: 'demo-error-1',
      title: 'Payment request times out during checkout',
      description: 'Customers see a timeout after submitting payment when the gateway responds slowly.',
      application: 'Checkout',
      module: 'Payment API',
      severity: 'critical',
      status: 'open',
      stackTrace: 'Error: Gateway request timed out\n    at PaymentClient.charge (src/payment/client.js:84:12)\n    at Checkout.submit (src/checkout/submit.js:41:8)',
      reproductionSteps: '1. Add an item to the cart.\n2. Use the delayed test payment gateway.\n3. Submit the order.',
      occurredAt: hoursAgo(2),
      createdAt: hoursAgo(2),
      updatedAt: hoursAgo(2),
      debuggingNotes: [],
    },
    {
      _id: 'demo-error-2',
      title: 'Checkout payment gateway request timeout',
      description: 'The payment request times out when the gateway is slow to respond during checkout.',
      application: 'Checkout',
      module: 'Payment API',
      severity: 'high',
      status: 'in_progress',
      stackTrace: 'Error: Request exceeded timeout\n    at PaymentClient.charge (src/payment/client.js:91:10)',
      reproductionSteps: '',
      occurredAt: hoursAgo(8),
      createdAt: hoursAgo(8),
      updatedAt: hoursAgo(3),
      debuggingNotes: [
        {
          _id: 'demo-note-1',
          body: 'Checking the gateway retry policy and timeout configuration.',
          createdAt: hoursAgo(3),
        },
      ],
    },
    {
      _id: 'demo-error-3',
      title: 'Profile avatar upload returns server error',
      description: 'Uploading a PNG avatar larger than 5 MB returns an unexpected server response.',
      application: 'Accounts',
      module: 'Profile',
      severity: 'medium',
      status: 'open',
      stackTrace: 'TypeError: Cannot read properties of undefined (reading "path")\n    at AvatarController.upload (src/profile/avatar.js:28:16)',
      reproductionSteps: 'Choose a PNG image larger than 5 MB on the profile page.',
      occurredAt: hoursAgo(26),
      createdAt: hoursAgo(26),
      updatedAt: hoursAgo(26),
      debuggingNotes: [],
    },
    {
      _id: 'demo-error-4',
      title: 'Search results do not update after changing filters',
      description: 'The results table still shows the previous application after selecting another filter.',
      application: 'Admin Portal',
      module: 'Search',
      severity: 'low',
      status: 'resolved',
      stackTrace: '',
      reproductionSteps: '',
      occurredAt: hoursAgo(48),
      createdAt: hoursAgo(48),
      updatedAt: hoursAgo(32),
      debuggingNotes: [],
    },
    {
      _id: 'demo-error-5',
      title: 'Invoice export fails for accounts with no address',
      description: 'CSV export fails when the billing address is missing from the account profile.',
      application: 'Billing',
      module: 'Invoice Export',
      severity: 'high',
      status: 'open',
      stackTrace: 'ValidationError: billingAddress is required\n    at InvoiceExport.build (src/billing/export.js:107:14)',
      reproductionSteps: '',
      occurredAt: hoursAgo(72),
      createdAt: hoursAgo(72),
      updatedAt: hoursAgo(72),
      debuggingNotes: [],
    },
    {
      _id: 'demo-error-6',
      title: 'Notification badge count is incorrect',
      description: 'The header badge remains visible after all notifications have been marked as read.',
      application: 'Notifications',
      module: 'Header',
      severity: 'medium',
      status: 'resolved',
      stackTrace: '',
      reproductionSteps: '',
      occurredAt: hoursAgo(96),
      createdAt: hoursAgo(96),
      updatedAt: hoursAgo(80),
      debuggingNotes: [],
    },
  ]
}

export function getReports() {
  const reports = readStored(STORAGE_KEYS.errors, null)
  if (reports !== null) return reports
  const seededReports = makeSeedReports()
  writeStored(STORAGE_KEYS.errors, seededReports)
  return seededReports
}

export function getRelations() {
  return readStored(STORAGE_KEYS.relations, [])
}
