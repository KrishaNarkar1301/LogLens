const ErrorReport = require('../models/ErrorReport');
const ErrorRelation = require('../models/ErrorRelation');

const SORT_FIELDS = new Set(['occurredAt', 'createdAt', 'severity', 'status', 'application']);
const STATUSES = new Set(['open', 'in_progress', 'resolved']);

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function parsePositiveInteger(value, fallback, maximum = Number.MAX_SAFE_INTEGER) {
  if (value === undefined) {
    return fallback;
  }

  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > maximum) {
    return null;
  }
  return parsed;
}

function invalidQuery(response, message) {
  response.status(400).json({
    error: { code: 'INVALID_QUERY', message },
  });
}

async function createError(request, response) {
  const {
    title,
    description,
    application,
    module,
    severity,
    stackTrace,
    reproductionSteps,
    occurredAt,
  } = request.body || {};
  const report = await ErrorReport.create({
    title,
    description,
    application,
    module,
    severity,
    stackTrace,
    reproductionSteps,
    occurredAt,
  });

  response.status(201).json({ data: report });
}

async function getDashboardSummary(_request, response) {
  const [total, open, inProgress, resolved, critical] = await Promise.all([
    ErrorReport.countDocuments(),
    ErrorReport.countDocuments({ status: 'open' }),
    ErrorReport.countDocuments({ status: 'in_progress' }),
    ErrorReport.countDocuments({ status: 'resolved' }),
    ErrorReport.countDocuments({ severity: 'critical' }),
  ]);

  response.json({
    data: { total, open, inProgress, resolved, critical },
  });
}

async function listErrors(request, response) {
  const page = parsePositiveInteger(request.query.page, 1);
  const limit = parsePositiveInteger(request.query.limit, 20, 100);
  if (page === null || limit === null) {
    return invalidQuery(response, 'page and limit must be positive integers; limit cannot exceed 100');
  }

  const filter = {};
  for (const field of ['application', 'severity', 'status']) {
    if (request.query[field] !== undefined) {
      filter[field] = request.query[field];
    }
  }

  const search = typeof request.query.q === 'string' ? request.query.q.trim() : '';
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ title: pattern }, { description: pattern }];
  }

  if (filter.severity && !['critical', 'high', 'medium', 'low'].includes(filter.severity)) {
    return invalidQuery(response, 'severity is not supported');
  }
  if (filter.status && !STATUSES.has(filter.status)) {
    return invalidQuery(response, 'status is not supported');
  }

  const sortBy = request.query.sortBy || 'occurredAt';
  if (!SORT_FIELDS.has(sortBy)) {
    return invalidQuery(response, 'sortBy is not supported');
  }
  const direction = request.query.order || 'desc';
  if (direction !== 'asc' && direction !== 'desc') {
    return invalidQuery(response, 'order must be asc or desc');
  }

  const [reports, total] = await Promise.all([
    ErrorReport.find(filter)
      .sort({ [sortBy]: direction === 'asc' ? 1 : -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    ErrorReport.countDocuments(filter),
  ]);

  response.json({
    data: reports,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
}

async function getError(request, response) {
  const report = await ErrorReport.findById(request.params.id).lean();
  if (!report) {
    return response.status(404).json({
      error: { code: 'ERROR_NOT_FOUND', message: 'Error report not found' },
    });
  }
  if (request.user.role !== 'DEVELOPER') {
    return response.json({ data: report });
  }

  const relations = await ErrorRelation.find({ errorIds: report._id }).select('errorIds').lean();
  const relatedIds = relations.flatMap((relation) =>
    relation.errorIds.filter((id) => id.toString() !== report._id.toString()),
  );
  const relatedErrors = await ErrorReport.find({ _id: { $in: relatedIds } })
    .select('title application status severity occurredAt')
    .lean();
  response.json({ data: { ...report, relatedErrors } });
}

async function updateStatus(request, response) {
  const { status } = request.body || {};
  if (!STATUSES.has(status)) {
    return invalidQuery(response, 'status must be open, in_progress, or resolved');
  }

  const report = await ErrorReport.findByIdAndUpdate(
    request.params.id,
    { $set: { status } },
    { new: true, runValidators: true },
  );
  if (!report) {
    return response.status(404).json({
      error: { code: 'ERROR_NOT_FOUND', message: 'Error report not found' },
    });
  }
  response.json({ data: report });
}

async function updateReproductionSteps(request, response) {
  const { reproductionSteps } = request.body || {};
  if (typeof reproductionSteps !== 'string' || reproductionSteps.length > 10000) {
    return invalidQuery(response, 'reproductionSteps must be a string of at most 10000 characters');
  }

  const report = await ErrorReport.findByIdAndUpdate(
    request.params.id,
    { $set: { reproductionSteps: reproductionSteps.trim() } },
    { new: true, runValidators: true },
  );
  if (!report) {
    return response.status(404).json({
      error: { code: 'ERROR_NOT_FOUND', message: 'Error report not found' },
    });
  }
  response.json({ data: { reproductionSteps: report.reproductionSteps } });
}

async function addDebuggingNote(request, response) {
  const body =
    typeof request.body?.body === 'string' ? request.body.body.trim() : '';
  if (!body || body.length > 5000) {
    return invalidQuery(response, 'note body must contain 1 to 5000 characters');
  }

  const report = await ErrorReport.findByIdAndUpdate(
    request.params.id,
    { $push: { debuggingNotes: { body } } },
    { new: true, runValidators: true },
  );
  if (!report) {
    return response.status(404).json({
      error: { code: 'ERROR_NOT_FOUND', message: 'Error report not found' },
    });
  }
  response.status(201).json({ data: report.debuggingNotes.at(-1) });
}

module.exports = {
  addDebuggingNote,
  createError,
  getDashboardSummary,
  getError,
  listErrors,
  updateStatus,
  updateReproductionSteps,
};
