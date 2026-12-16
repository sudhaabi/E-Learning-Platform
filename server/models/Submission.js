const mongoose = require('mongoose');

const submissionSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
  title: { type: String, required: true, trim: true },
  text: { type: String, required: true },
  similarity: { type: Number, default: 0 },   // 0..1 highest similarity vs prior submissions
  matchedWith: { type: mongoose.Schema.Types.ObjectId, ref: 'Submission' },
  flagged: { type: Boolean, default: false },
  feedback: { type: String, default: '' },
}, { timestamps: true });

module.exports = mongoose.model('Submission', submissionSchema);
