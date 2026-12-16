const mongoose = require('mongoose');

const progressSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
  module: { type: mongoose.Schema.Types.ObjectId, ref: 'Module', required: true },
  completed: { type: Boolean, default: false },
  completedAt: Date,
  lastAccessed: { type: Date, default: Date.now },
}, { timestamps: true });

progressSchema.index({ student: 1, course: 1, module: 1 }, { unique: true });

module.exports = mongoose.model('Progress', progressSchema);
