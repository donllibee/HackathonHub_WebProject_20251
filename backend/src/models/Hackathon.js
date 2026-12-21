const mongoose = require('mongoose');
const { limits } = require('../utils/validateHackathon');
const definition = {};
for (const [field, maxlength] of Object.entries(limits)) {
  definition[field] = { type: String, trim: true, required: field !== 'sourceUrl', maxlength };
  if (field.endsWith('Url')) definition[field].validate = value => {
    if (value == null) return true;
    try { return ['http:', 'https:'].includes(new URL(value).protocol); } catch { return false; }
  };
}
const schema = new mongoose.Schema({
  ...definition,
  format: { type: String, required: true, enum: ['online', 'offline', 'hybrid'] },
  registrationDeadline: { type: Date, required: true },
  startDate: { type: Date, required: true },
  endDate: { type: Date, default: null },
  archived: { type: Boolean, default: false, required: true },
  source: { type: String, trim: true, maxlength: 50 },
  sourceId: { type: String, trim: true, maxlength: 100 },
}, { timestamps: true, versionKey: false });
schema.index({ source: 1, sourceId: 1 }, { unique: true, sparse: true });
schema.pre('validate', function () {
  if (this.registrationDeadline > this.startDate) this.invalidate('registrationDeadline', 'Deadline must not exceed startDate');
  if (this.endDate && this.endDate < this.startDate) this.invalidate('endDate', 'endDate must not precede startDate');
});
module.exports = mongoose.model('Hackathon', schema);
