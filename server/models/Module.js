const mongoose = require('mongoose');

const contentItemSchema = new mongoose.Schema({
  type: { type: String, enum: ['video', 'pdf', 'notes', 'link'], default: 'notes' },
  title: { type: String, required: true },
  url: { type: String },            // external link or /uploads/... path
  filename: { type: String },       // original uploaded file name
  duration: { type: String, default: '' },
});

const moduleSchema = new mongoose.Schema({
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
  title: { type: String, required: true, trim: true },
  order: { type: Number, default: 0 },
  content: [contentItemSchema],
}, { timestamps: true });

module.exports = mongoose.model('Module', moduleSchema);
