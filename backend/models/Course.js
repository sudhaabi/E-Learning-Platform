const mongoose = require('mongoose');

const moduleSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String },
  contentType: { type: String, enum: ['notes', 'video', 'pdf'], default: 'notes' },
  contentUrl: { type: String },
  notesContent: { type: String },
  readingTimeMinutes: { type: Number, default: 10 },
  order: { type: Number, default: 1 }
});

const courseSchema = new mongoose.Schema({
  title: { type: String, required: true },
  code: { type: String, required: true, unique: true },
  description: { type: String, required: true },
  department: { type: String, default: 'Computer Science and Engineering' },
  instructor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  instructorName: { type: String, default: 'Faculty' },
  level: { type: String, enum: ['Beginner', 'Intermediate', 'Advanced'], default: 'Intermediate' },
  thumbnail: { type: String },
  modules: [moduleSchema],
  enrolledStudents: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Course', courseSchema);
