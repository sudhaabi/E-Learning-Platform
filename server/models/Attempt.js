const mongoose = require('mongoose');

const answerSchema = new mongoose.Schema({
  question: { type: mongoose.Schema.Types.ObjectId, required: true },
  answer: { type: mongoose.Schema.Types.Mixed, default: null },
  correct: { type: Boolean, default: false },
  marksAwarded: { type: Number, default: 0 },
});

const attemptSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  quiz: { type: mongoose.Schema.Types.ObjectId, ref: 'Quiz', required: true, index: true },
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  answers: [answerSchema],
  score: { type: Number, default: 0 },
  maxScore: { type: Number, default: 0 },
  overrideScore: { type: Number },                      // manual override by faculty
  overrideNote: { type: String, default: '' },
  overriddenBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  startedAt: { type: Date, default: Date.now },
  completedAt: Date,
  timeTaken: { type: Number, default: 0 },              // seconds
}, { timestamps: true });

// Effective score = manual override if present, else auto score
attemptSchema.virtual('effectiveScore').get(function () {
  return this.overrideScore != null ? this.overrideScore : this.score;
});
attemptSchema.set('toJSON', { virtuals: true });

module.exports = mongoose.model('Attempt', attemptSchema);
