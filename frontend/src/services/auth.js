import * as backendAuth from './backend/auth.js'
import * as demoAuth from './demo/auth.js'
import { isDemoMode } from './provider.js'

const authProvider = isDemoMode ? demoAuth : backendAuth

export { isDemoMode }
export const getCurrentUser = (...args) => authProvider.getCurrentUser(...args)
export const signup = (...args) => authProvider.signup(...args)
export const login = (...args) => authProvider.login(...args)
export const logout = (...args) => authProvider.logout(...args)
