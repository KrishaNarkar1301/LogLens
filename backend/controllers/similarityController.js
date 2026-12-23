const mongoose = require('mongoose');
const ErrorReport = require('../models/ErrorReport');
const ErrorRelation = require('../models/ErrorRelation');
const { jaccardSimilarity } = require('../utils/textSimilarity');

const SIMILARITY_THRESHOLD = 0.25;
const DEFAULT_LIMIT = 5;
const MAX_LIMIT = 10;

function parseLimit(value) {
  if (value === undefined) {
    return DEFAULT_LIMIT;
  }
  const limit = Number(value);
  return Number.isInteger(limit) && limit >= 1 && limit <= MAX_LIMIT ? limit : null;
}

async function getSimilarErrors(request, response) {
  const limit = parseLimit(request.query.limit);
  if (limit === null) {
    return response.status(400).json({
      error: { code: 'INVALID_QUERY', message: `limit must be between 1 and ${MAX_LIMIT}` },
    });
  }

  const report = await ErrorReport.findById(request.params.id).lean();
  if (!report) {
    return response.status(404).json({
      error: { code: 'ERROR_NOT_FOUND', message: 'Error report not found' },
    });
  }
  if (!report.normalizedTokens.length) {
    return response.json({ data: [], threshold: SIMILARITY_THRESHOLD });
  }

  const relations = await ErrorRelation.find({ errorIds: report._id }).select('errorIds').lean();
  const relatedIds = new Set(
    relations.flatMap((relation) =>
      relation.errorIds.map((id) => id.toString()).filter((id) => id !== report._id.toString()),
    ),
  );
  const candidates = await ErrorReport.find({
    _id: { $ne: report._id, $nin: [...relatedIds].map((id) => new mongoose.Types.ObjectId(id)) },
    normalizedTokens: { $in: report.normalizedTokens },
  })
    .sort({ occurredAt: -1 })
    .limit(500)
    .lean();

  const data = candidates
    .map((candidate) => ({
      report: {
        _id: candidate._id,
        title: candidate.title,
        description: candidate.description,
        application: candidate.application,
        module: candidate.module,
        severity: candidate.severity,
        status: candidate.status,
        occurredAt: candidate.occurredAt,
      },
      score: jaccardSimilarity(report.normalizedTokens, candidate.normalizedTokens),
    }))
    .filter((candidate) => candidate.score >= SIMILARITY_THRESHOLD)
    .sort((left, right) => right.score - left.score)
    .slice(0, limit);

  response.json({
    data,
    threshold: SIMILARITY_THRESHOLD,
    limitation:
      'Suggestions compare normalized words in the title and description; reports with different wording may not appear.',
  });
}

async function confirmRelatedError(request, response) {
  const { id, relatedId } = request.params;
  if (!mongoose.isValidObjectId(id) || !mongoose.isValidObjectId(relatedId)) {
    return response.status(400).json({
      error: { code: 'INVALID_ID', message: 'Both error IDs must be valid' },
    });
  }
  if (id === relatedId) {
    return response.status(400).json({
      error: { code: 'INVALID_RELATION', message: 'An error cannot be related to itself' },
    });
  }

  const [first, second] = await Promise.all([
    ErrorReport.exists({ _id: id }),
    ErrorReport.exists({ _id: relatedId }),
  ]);
  if (!first || !second) {
    return response.status(404).json({
      error: { code: 'ERROR_NOT_FOUND', message: 'Both error reports must exist' },
    });
  }

  const errorIds = [new mongoose.Types.ObjectId(id), new mongoose.Types.ObjectId(relatedId)]
    .sort((left, right) => left.toString().localeCompare(right.toString()));
  const pairKey = errorIds.map((errorId) => errorId.toString()).join(':');

  let relation;
  try {
    relation = await ErrorRelation.findOneAndUpdate(
      { pairKey },
      { $setOnInsert: { errorIds, pairKey, confirmedAt: new Date() } },
      { upsert: true, new: true, runValidators: true },
    );
  } catch (error) {
    if (error.code !== 11000) {
      throw error;
    }
    relation = await ErrorRelation.findOne({ pairKey });
  }

  response.status(201).json({ data: relation });
}

module.exports = { confirmRelatedError, getSimilarErrors };
