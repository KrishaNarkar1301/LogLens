import * as backendErrors from './backend/errors.js'
import * as demoErrors from './demo/errors.js'
import { isDemoMode } from './provider.js'

const errorProvider = isDemoMode ? demoErrors : backendErrors

export const getDashboardSummary = (...args) => errorProvider.getDashboardSummary(...args)
export const getErrors = (...args) => errorProvider.getErrors(...args)
export const getError = (...args) => errorProvider.getError(...args)
export const createError = (...args) => errorProvider.createError(...args)
export const updateErrorStatus = (...args) => errorProvider.updateErrorStatus(...args)
export const addDebuggingNote = (...args) => errorProvider.addDebuggingNote(...args)
export const updateReproductionSteps = (...args) => errorProvider.updateReproductionSteps(...args)
export const getSimilarErrors = (...args) => errorProvider.getSimilarErrors(...args)
export const confirmRelatedError = (...args) => errorProvider.confirmRelatedError(...args)
