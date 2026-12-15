const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, lowercase: true, trim: true, maxlength: 254, unique: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['user', 'admin'], default: 'user', required: true },
}, { timestamps: true });
schema.set('toJSON', { transform(doc, ret) { delete ret.passwordHash; return ret; } });
module.exports = mongoose.model('User', schema);
