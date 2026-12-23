const express = require('express');
const authenticate = require('../middleware/authenticate');
const requireRole = require('../middleware/authorize');
const {
  addDebuggingNote,
  createError,
  getDashboardSummary,
  getError,
  listErrors,
  updateStatus,
  updateReproductionSteps,
} = require('../controllers/errorsController');
const {
  confirmRelatedError,
  getSimilarErrors,
} = require('../controllers/similarityController');

const router = express.Router();

router.use(authenticate);
router.get('/dashboard/summary', getDashboardSummary);
router.get('/', listErrors);
router.post('/', requireRole('TESTER'), createError);
router.get('/:id/similar', requireRole('DEVELOPER'), getSimilarErrors);
router.post('/:id/related/:relatedId/confirm', requireRole('DEVELOPER'), confirmRelatedError);
router.get('/:id', getError);
router.patch('/:id/status', requireRole('DEVELOPER'), updateStatus);
router.patch('/:id/reproduction', requireRole('TESTER'), updateReproductionSteps);
router.post('/:id/notes', requireRole('DEVELOPER'), addDebuggingNote);

module.exports = router;
