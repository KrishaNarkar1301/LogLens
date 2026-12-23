import { createId, getRelations, getReports, STORAGE_KEYS, writeStored } from './storage.js'
import { jaccardSimilarity } from './similarity.js'

const STATUSES = new Set(['open', 'in_progress', 'resolved'])
const SIMILARITY_LIMITATION = 'Suggestions use shared words, not meaning. Differently worded reports may not appear; confirm related reports manually.'

function persistReports(reports) {
  writeStored(STORAGE_KEYS.errors, reports)
}

function findReport(reports, id) {
  const report = reports.find((item) => item._id === id)
  if (!report) throw new Error('Error report not found.')
  return report
}

function relatedTo(id, relations, reports) {
  const relatedIds = relations
    .filter(([left, right]) => left === id || right === id)
    .map(([left, right]) => left === id ? right : left)
  return relatedIds.map((relatedId) => reports.find(({ _id }) => _id === relatedId)).filter(Boolean)
}

export async function getDashboardSummary() {
  const reports = getReports()
  return {
    data: {
      total: reports.length,
      open: reports.filter(({ status }) => status === 'open').length,
      inProgress: reports.filter(({ status }) => status === 'in_progress').length,
      resolved: reports.filter(({ status }) => status === 'resolved').length,
      critical: reports.filter(({ severity }) => severity === 'critical').length,
    },
  }
}

export async function getErrors(params = {}) {
  const reports = getReports()
  const query = String(params.q || '').trim().toLowerCase()
  const filtered = reports.filter((report) => (
    (!query || `${report.title} ${report.description} ${report.application} ${report.module}`.toLowerCase().includes(query))
    && (!params.application || report.application.toLowerCase() === String(params.application).toLowerCase())
    && (!params.severity || report.severity === params.severity)
    && (!params.status || report.status === params.status)
  ))
  const sortBy = ['occurredAt', 'createdAt', 'title', 'severity', 'status'].includes(params.sortBy)
    ? params.sortBy
    : 'occurredAt'
  const direction = params.order === 'asc' ? 1 : -1
  filtered.sort((left, right) => {
    const a = left[sortBy]
    const b = right[sortBy]
    return typeof a === 'string' && typeof b === 'string'
      ? a.localeCompare(b) * direction
      : 0
  })
  const page = Math.max(1, Number.parseInt(params.page, 10) || 1)
  const limit = Math.min(100, Math.max(1, Number.parseInt(params.limit, 10) || 10))
  const start = (page - 1) * limit
  const data = filtered.slice(start, start + limit)
  return {
    data,
    pagination: {
      total: filtered.length,
      page,
      limit,
      pages: Math.ceil(filtered.length / limit),
    },
  }
}

export async function getError(id) {
  const reports = getReports()
  const report = findReport(reports, id)
  return { data: { ...report, relatedErrors: relatedTo(id, getRelations(), reports) } }
}

export async function createError(payload) {
  if (!payload.title?.trim() || !payload.description?.trim() || !payload.application?.trim()) {
    throw new Error('Title, description, and application are required.')
  }
  const now = new Date().toISOString()
  const report = {
    ...payload,
    _id: createId('demo-error'),
    title: payload.title.trim(),
    description: payload.description.trim(),
    application: payload.application.trim(),
    module: payload.module?.trim() || '',
    status: 'open',
    occurredAt: payload.occurredAt || now,
    createdAt: now,
    updatedAt: now,
    debuggingNotes: [],
    relatedErrors: [],
  }
  const reports = getReports()
  persistReports([report, ...reports])
  return { data: report }
}

export async function updateErrorStatus(id, status) {
  if (!STATUSES.has(status)) throw new Error('Choose a supported report status.')
  const reports = getReports()
  const report = findReport(reports, id)
  report.status = status
  report.updatedAt = new Date().toISOString()
  persistReports(reports)
  return { data: { status: report.status } }
}

export async function addDebuggingNote(id, body) {
  if (!body?.trim()) throw new Error('Debugging note cannot be empty.')
  const reports = getReports()
  const report = findReport(reports, id)
  const note = { _id: createId('demo-note'), body: body.trim(), createdAt: new Date().toISOString() }
  report.debuggingNotes ||= []
  report.debuggingNotes.push(note)
  report.updatedAt = new Date().toISOString()
  persistReports(reports)
  return { data: note }
}

export async function updateReproductionSteps(id, reproductionSteps) {
  const reports = getReports()
  const report = findReport(reports, id)
  report.reproductionSteps = String(reproductionSteps || '')
  report.updatedAt = new Date().toISOString()
  persistReports(reports)
  return { data: { reproductionSteps: report.reproductionSteps } }
}

export async function getSimilarErrors(id) {
  const reports = getReports()
  const report = findReport(reports, id)
  const existingRelated = new Set(relatedTo(id, getRelations(), reports).map(({ _id }) => _id))
  const data = reports
    .filter(({ _id }) => _id !== id && !existingRelated.has(_id))
    .map((candidate) => ({ report: candidate, score: jaccardSimilarity(report, candidate) }))
    .filter(({ score }) => score >= 0.2)
    .sort((left, right) => right.score - left.score)
    .slice(0, 5)
  return { data, limitation: SIMILARITY_LIMITATION }
}

export async function confirmRelatedError(id, relatedId) {
  if (id === relatedId) throw new Error('A report cannot be related to itself.')
  const reports = getReports()
  findReport(reports, id)
  findReport(reports, relatedId)
  const relations = getRelations()
  const pair = [id, relatedId].sort()
  if (!relations.some(([left, right]) => left === pair[0] && right === pair[1])) {
    writeStored(STORAGE_KEYS.relations, [...relations, pair])
  }
  return { data: { related: true } }
}
