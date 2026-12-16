const express = require('express');
const router = express.Router();
const { auth, role } = require('../middleware/auth');
const User = require('../models/User');
const Course = require('../models/Course');
const Quiz = require('../models/Quiz');
const Module = require('../models/Module');
const Attempt = require('../models/Attempt');
const Progress = require('../models/Progress');
const Submission = require('../models/Submission');

// GET /api/admin/users
router.get('/users', auth, role('admin'), async (req, res) => {
  try {
    const users = await User.find().sort('-createdAt');
    res.json({ users });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PATCH /api/admin/users/:id — change role
router.patch('/users/:id', auth, role('admin'), async (req, res) => {
  try {
    const { role: newRole } = req.body;
    if (!['student', 'faculty', 'admin'].includes(newRole)) return res.status(400).json({ error: 'Invalid role' });
    const user = await User.findByIdAndUpdate(req.params.id, { role: newRole }, { new: true });
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ user });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// DELETE /api/admin/users/:id
router.delete('/users/:id', auth, role('admin'), async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    await User.deleteOne({ _id: user._id });
    res.json({ message: 'User deleted' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/admin/courses
router.get('/courses', auth, role('admin'), async (req, res) => {
  try {
    const courses = await Course.find().populate('faculty', 'name email').sort('-createdAt');
    res.json({ courses });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// DELETE /api/admin/courses/:id
router.delete('/courses/:id', auth, role('admin'), async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ error: 'Course not found' });
    await Module.deleteMany({ course: course._id });
    await Quiz.deleteMany({ course: course._id });
    await Attempt.deleteMany({ course: course._id });
    await Progress.deleteMany({ course: course._id });
    await Submission.deleteMany({ course: course._id });
    await Course.deleteOne({ _id: course._id });
    res.json({ message: 'Course and related data deleted' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
