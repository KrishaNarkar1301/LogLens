const mongoose = require('mongoose');
const { normalizeTokens } = require('../utils/textSimilarity');

const debuggingNoteSchema = new mongoose.Schema(
  {
    body: { type: String, required: true, trim: true, maxlength: 5000 },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true },
);

const errorReportSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 300 },
    description: { type: String, required: true, trim: true, maxlength: 10000 },
    application: { type: String, required: true, trim: true, maxlength: 200 },
    module: { type: String, trim: true, maxlength: 200, default: '' },
    severity: {
      type: String,
      enum: ['critical', 'high', 'medium', 'low'],
      default: 'medium',
      required: true,
    },
    stackTrace: { type: String, trim: true, maxlength: 50000, default: '' },
    reproductionSteps: { type: String, trim: true, maxlength: 10000, default: '' },
    occurredAt: { type: Date, default: Date.now, required: true },
    status: {
      type: String,
      enum: ['open', 'in_progress', 'resolved'],
      default: 'open',
      required: true,
    },
    debuggingNotes: { type: [debuggingNoteSchema], default: [] },
    normalizedTokens: { type: [String], default: [] },
  },
  { timestamps: true },
);

errorReportSchema.index({ status: 1, severity: 1, application: 1, occurredAt: -1 });
errorReportSchema.index({ title: 'text', description: 'text' });
errorReportSchema.index({ normalizedTokens: 1 });

errorReportSchema.pre('validate', function setNormalizedTokens() {
  this.normalizedTokens = normalizeTokens(`${this.title || ''} ${this.description || ''}`);
});

module.exports = mongoose.model('ErrorReport', errorReportSchema);
