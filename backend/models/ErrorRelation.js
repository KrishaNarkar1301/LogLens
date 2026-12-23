const mongoose = require('mongoose');

const errorRelationSchema = new mongoose.Schema(
  {
    errorIds: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'ErrorReport' }],
      required: true,
      validate: {
        validator(ids) {
          return (
            ids.length === 2 &&
            ids[0].toString() !== ids[1].toString() &&
            ids[0].toString() < ids[1].toString()
          );
        },
        message: 'A relation must contain two distinct, sorted error IDs',
      },
    },
    pairKey: { type: String, required: true },
    confirmedAt: { type: Date, default: Date.now, required: true },
  },
  { timestamps: true },
);

errorRelationSchema.pre('validate', function setPairKey() {
  this.pairKey = this.errorIds.map((id) => id.toString()).join(':');
});

errorRelationSchema.index({ pairKey: 1 }, { unique: true });
errorRelationSchema.index({ errorIds: 1 });

module.exports = mongoose.model('ErrorRelation', errorRelationSchema);
