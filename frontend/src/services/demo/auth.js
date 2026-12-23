import { createId, readStored, STORAGE_KEYS, writeStored } from './storage.js'

const DEMO_ACCOUNTS = [
  { id: 'demo-tester', name: 'Taylor Tester', email: 'tester@loglens.demo', password: 'Tester123!', role: 'TESTER' },
  { id: 'demo-developer', name: 'Dev Developer', email: 'developer@loglens.demo', password: 'Developer123!', role: 'DEVELOPER' },
]

function safeUser(account) {
  return { id: account.id, name: account.name, email: account.email, role: account.role }
}

function getAccounts() {
  return readStored(STORAGE_KEYS.accounts, [])
}

async function digestPassword(password) {
  if (!globalThis.crypto?.subtle || typeof TextEncoder === 'undefined') {
    throw new Error('This browser does not support secure demo account storage. Try a current browser on localhost.')
  }
  const bytes = new TextEncoder().encode(password)
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

export async function getCurrentUser() {
  const session = readStored(STORAGE_KEYS.session, null)
  if (!session?.id) return null
  if (DEMO_ACCOUNTS.some((account) => account.id === session.id)) {
    const account = DEMO_ACCOUNTS.find(({ id }) => id === session.id)
    return safeUser(account)
  }
  const account = getAccounts().find(({ id }) => id === session.id)
  if (!account) {
    writeStored(STORAGE_KEYS.session, null)
    return null
  }
  return safeUser(account)
}

export async function signup(payload) {
  const name = payload.name?.trim()
  const email = payload.email?.trim().toLowerCase()
  const password = payload.password
  const role = payload.role
  if (!name || !email || !password || !role) {
    throw new Error('Name, email, password, and role are required.')
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Enter a valid email address.')
  }
  if (password.length < 8) throw new Error('Password must be at least 8 characters.')
  if (password.length > 72) throw new Error('Password must be 72 characters or fewer.')
  if (!['TESTER', 'DEVELOPER'].includes(role)) throw new Error('Choose a valid account role.')
  const accounts = getAccounts()
  if (
    accounts.some((account) => account.email === email)
    || DEMO_ACCOUNTS.some((account) => account.email === email)
  ) {
    throw new Error('An account with this email already exists.')
  }
  const account = {
    id: createId('demo-user'),
    name,
    email,
    role,
    passwordDigest: await digestPassword(password),
  }
  writeStored(STORAGE_KEYS.accounts, [...accounts, account])
  const user = safeUser(account)
  writeStored(STORAGE_KEYS.session, user)
  return user
}

export async function login({ email, password }) {
  const normalizedEmail = email?.trim().toLowerCase()
  const builtIn = DEMO_ACCOUNTS.find((account) => (
    account.email === normalizedEmail && account.password === password
  ))
  if (builtIn) {
    const user = safeUser(builtIn)
    writeStored(STORAGE_KEYS.session, user)
    return user
  }
  const account = getAccounts().find(({ email: savedEmail }) => savedEmail === normalizedEmail)
  const passwordDigest = password ? await digestPassword(password) : ''
  if (!account || account.passwordDigest !== passwordDigest) {
    throw new Error('Invalid email or password.')
  }
  const user = safeUser(account)
  writeStored(STORAGE_KEYS.session, user)
  return user
}

export async function logout() {
  writeStored(STORAGE_KEYS.session, null)
}
