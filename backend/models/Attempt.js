const mongoose = require('mongoose');

const attemptAnswerSchema = new mongoose.Schema({
  questionId: { type: String, required: true },
  questionText: { type: String },
  studentAnswer: { type: String },
  correctAnswer: { type: String },
  isCorrect: { type: Boolean, default: false },
  pointsEarned: { type: Number, default: 0 },
  maxPoints: { type: Number, default: 1 },
  explanation: { type: String }
});

const attemptSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  studentName: { type: String, required: true },
  studentEmail: { type: String },
  quiz: { type: mongoose.Schema.Types.ObjectId, ref: 'Quiz', required: true },
  quizTitle: { type: String, required: true },
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course' },
  courseTitle: { type: String },
  answers: [attemptAnswerSchema],
  totalScore: { type: Number, default: 0 },
  maxScore: { type: Number, default: 0 },
  percentage: { type: Number, default: 0 },
  passed: { type: Boolean, default: false },
  timeTakenSeconds: { type: Number, default: 0 },
  submittedAt: { type: Date, default: Date.now },
  manualOverride: {
    isOverridden: { type: Boolean, default: false },
    adjustedScore: { type: Number },
    remarks: { type: String },
    gradedBy: { type: String },
    updatedAt: { type: Date }
  }
});

module.exports = mongoose.model('Attempt', attemptSchema);
