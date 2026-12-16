const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
  type: { type: String, enum: ['mcq', 'truefalse', 'short'], default: 'mcq' },
  text: { type: String, required: true },
  options: [String],                                  // mcq / truefalse
  correctAnswer: { type: mongoose.Schema.Types.Mixed }, // index (mcq) / 'T'|'F' (tf)
  acceptedAnswers: [String],                          // short: list of acceptable answers
  marks: { type: Number, default: 1 },
});

const quizSchema = new mongoose.Schema({
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
  module: { type: mongoose.Schema.Types.ObjectId, ref: 'Module' },
  title: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  timeLimit: { type: Number, default: 10 },           // minutes
  randomize: { type: Boolean, default: true },
  published: { type: Boolean, default: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  questions: [questionSchema],
}, { timestamps: true });

module.exports = mongoose.model('Quiz', quizSchema);
