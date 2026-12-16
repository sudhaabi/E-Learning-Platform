const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const router = express.Router();
const { auth, role } = require('../middleware/auth');
const Course = require('../models/Course');
const Module = require('../models/Module');
const Quiz = require('../models/Quiz');
const Progress = require('../models/Progress');
const Submission = require('../models/Submission');
const { checkPlagiarism } = require('../utils/plagiarism');

const UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: UPLOAD_DIR,
  filename: (req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${unique}${path.extname(file.originalname)}`);
  },
});
const upload = multer({ storage, limits: { fileSize: 100 * 1024 * 1024 } }); // 100 MB

function canManageCourse(course, user) {
  return user.role === 'admin' || String(course.faculty) === String(user._id);
}

// GET /api/courses
router.get('/', auth, async (req, res) => {
  try {
    let courses;
    if (req.user.role === 'faculty') {
      courses = await Course.find({ faculty: req.user._id }).populate('faculty', 'name');
    } else {
      courses = await Course.find().populate('faculty', 'name');
    }
    res.json({ courses });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST /api/courses  (faculty/admin)
router.post('/', auth, role('faculty', 'admin'), async (req, res) => {
  try {
    const { title, code, description, color } = req.body;
    if (!title || !code) return res.status(400).json({ error: 'Title and code are required' });
    const course = await Course.create({
      title, code, description,
      color: color || ['#6366f1', '#0ea5e9', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'][Math.floor(Math.random() * 6)],
      faculty: req.user._id,
    });
    res.status(201).json({ course });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/courses/:id  — course with modules, quizzes, and student progress
router.get('/:id', auth, async (req, res) => {
  try {
    const course = await Course.findById(req.params.id).populate('faculty', 'name');
    if (!course) return res.status(404).json({ error: 'Course not found' });

    const modules = await Module.find({ course: course._id }).sort('order');
    const quizzes = await Quiz.find({ course: course._id, published: true }).select('-questions.correctAnswer -questions.acceptedAnswers');

    let progress = null;
    if (req.user.role === 'student') {
      const rows = await Progress.find({ student: req.user._id, course: course._id });
      const done = rows.filter(r => r.completed).length;
      progress = {
        completedModules: done,
        totalModules: modules.length,
        percent: modules.length ? Math.round((done / modules.length) * 100) : 0,
        rows,
      };
    }
    res.json({ course, modules, quizzes, progress });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST /api/courses/:id/modules — add module (faculty/admin)
router.post('/:id/modules', auth, role('faculty', 'admin'), async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ error: 'Course not found' });
    if (!canManageCourse(course, req.user)) return res.status(403).json({ error: 'Forbidden' });

    const count = await Module.countDocuments({ course: course._id });
    const mod = await Module.create({ course: course._id, title: req.body.title, order: count });
    res.status(201).json({ module: mod });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST /api/modules/:id/content — upload / link content item (faculty/admin)
router.post('/modules/:id/content', auth, role('faculty', 'admin'), upload.single('file'), async (req, res) => {
  try {
    const mod = await Module.findById(req.params.id).populate('course');
    if (!mod) return res.status(404).json({ error: 'Module not found' });
    const course = await Course.findById(mod.course._id || mod.course);
    if (!canManageCourse(course, req.user)) return res.status(403).json({ error: 'Forbidden' });

    const { type, title, url, duration } = req.body;
    const item = { type, title: title || 'Untitled', duration: duration || '' };
    if (req.file) {
      item.filename = req.file.originalname;
      item.url = `/uploads/${req.file.filename}`;
    } else {
      item.url = url || '';
    }
    mod.content.push(item);
    await mod.save();
    res.status(201).json({ module: mod });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST /api/courses/:id/assignments — student submits assignment (plagiarism-aware)
router.post('/:id/assignments', auth, role('student'), async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ error: 'Course not found' });
    const { title, text } = req.body;
    if (!title || !text) return res.status(400).json({ error: 'Title and text are required' });

    const prior = await Submission.find({ course: course._id }).select('text');
    const result = checkPlagiarism(text, prior);
    const submission = await Submission.create({
      student: req.user._id, course: course._id, title, text,
      similarity: Number(result.similarity.toFixed(3)),
      matchedWith: result.matchedWith,
      flagged: result.flagged,
    });
    res.status(201).json({ submission });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/courses/:id/assignments — student: own; faculty/admin: all with flags
router.get('/:id/assignments', auth, async (req, res) => {
  try {
    const filter = { course: req.params.id };
    if (req.user.role === 'student') filter.student = req.user._id;
    const submissions = await Submission.find(filter)
      .populate('student', 'name email')
      .sort('-createdAt');
    res.json({ submissions });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PATCH /api/submissions/:id/feedback — faculty/admin feedback
router.patch('/submissions/:id/feedback', auth, role('faculty', 'admin'), async (req, res) => {
  try {
    const sub = await Submission.findById(req.params.id);
    if (!sub) return res.status(404).json({ error: 'Submission not found' });
    sub.feedback = req.body.feedback || '';
    sub.flagged = req.body.flagged != null ? Boolean(req.body.flagged) : sub.flagged;
    await sub.save();
    res.json({ submission: sub });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST /api/progress/:moduleId/complete — student marks module complete
router.post('/progress/:moduleId/complete', auth, role('student'), async (req, res) => {
  try {
    const mod = await Module.findById(req.params.moduleId);
    if (!mod) return res.status(404).json({ error: 'Module not found' });
    const row = await Progress.findOneAndUpdate(
      { student: req.user._id, course: mod.course, module: mod._id },
      { completed: true, completedAt: new Date(), lastAccessed: new Date() },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
    res.json({ progress: row });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
