const express = require('express');
const router = express.Router();
const { auth, role } = require('../middleware/auth');
const Attempt = require('../models/Attempt');
const Progress = require('../models/Progress');
const Submission = require('../models/Submission');
const User = require('../models/User');
const Module = require('../models/Module');
const Course = require('../models/Course');
const Quiz = require('../models/Quiz');

// GET /api/analytics/course/:id — faculty (owner) or admin: performance trends, engagement, at-risk
router.get('/course/:id', auth, role('faculty', 'admin'), async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ error: 'Course not found' });
    const isOwner = String(course.faculty) === String(req.user._id);
    if (!isOwner && req.user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });

    const quizzes = await Quiz.find({ course: course._id });
    const attempts = await Attempt.find({ course: course._id }).populate('student', 'name email').populate('quiz', 'title');
    const modules = await Module.find({ course: course._id });
    const progressRows = await Progress.find({ course: course._id });
    const submissions = await Submission.find({ course: course._id }).populate('student', 'name');

    // per-quiz performance trends (average effective score % by attempt order)
    const quizStats = quizzes.map(q => {
      const qa = attempts.filter(a => String(a.quiz._id) === String(q._id) && a.completedAt);
      const avg = qa.length ? qa.reduce((s, a) => s + (a.effectiveScore ?? a.score), 0) / qa.length : 0;
      const trend = qa
        .slice()
        .sort((a, b) => new Date(a.completedAt) - new Date(b.completedAt))
        .map((a, i) => ({
          n: i + 1,
          pct: a.maxScore ? Math.round(((a.effectiveScore ?? a.score) / a.maxScore) * 100) : 0,
        }));
      return { quizId: q._id, title: q.title, attempts: qa.length, avgScore: Number(avg.toFixed(2)), maxScore: q.questions.reduce((s, x) => s + (x.marks || 1), 0), trend };
    });

    // engagement: module completion rates
    const engagement = modules.map(m => {
      const total = progressRows.filter(p => String(p.module) === String(m._id)).length;
      const done = progressRows.filter(p => String(p.module) === String(m._id) && p.completed).length;
      return { moduleId: m._id, title: m.title, completed: done, total, percent: total ? Math.round((done / total) * 100) : 0 };
    });

    // at-risk students: avg effective score < 50% OR progress < 40%
    const students = new Set();
    attempts.forEach(a => students.add(String(a.student._id)));
    progressRows.forEach(p => students.add(String(p.student._id)));
    const atRisk = [];
    for (const sid of students) {
      const sa = attempts.filter(a => String(a.student._id) === sid && a.completedAt);
      const avgPct = sa.length
        ? sa.reduce((s, a) => s + (a.maxScore ? (a.effectiveScore ?? a.score) / a.maxScore : 0), 0) / sa.length
        : null;
      const sp = progressRows.filter(p => String(p.student._id) === sid);
      const progressPct = sp.length ? sp.filter(p => p.completed).length / sp.length : 0;
      const risky = (avgPct != null && avgPct < 0.5) || (sp.length > 0 && progressPct < 0.4);
      if (risky) {
        const u = await User.findById(sid);
        atRisk.push({
          studentId: sid,
          name: u ? u.name : 'Unknown',
          email: u ? u.email : '',
          avgScorePct: avgPct != null ? Math.round(avgPct * 100) : null,
          progressPct: Math.round(progressPct * 100),
        });
      }
    }

    // plagiarism flags
    const flaggedSubmissions = submissions.filter(s => s.flagged).map(s => ({
      id: s._id, student: s.student?.name || 'Unknown', title: s.title,
      similarity: Math.round(s.similarity * 100),
    }));

    res.json({ course, quizStats, engagement, atRisk, flaggedSubmissions, totals: { attempts: attempts.length, submissions: submissions.length } });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/analytics/platform — admin: cross-course stats
router.get('/platform', auth, role('admin'), async (req, res) => {
  try {
    const users = await User.countDocuments();
    const students = await User.countDocuments({ role: 'student' });
    const faculty = await User.countDocuments({ role: 'faculty' });
    const courses = await Course.countDocuments();
    const quizzes = await Quiz.countDocuments();
    const attempts = await Attempt.countDocuments({ completedAt: { $ne: null } });
    const submissions = await Submission.countDocuments();
    const flagged = await Submission.countDocuments({ flagged: true });
    const modules = await Module.countDocuments();

    // recent attempts
    const recent = await Attempt.find({ completedAt: { $ne: null } })
      .populate('student', 'name').populate('quiz', 'title').populate('course', 'title code')
      .sort('-completedAt').limit(10);

    res.json({ users, students, faculty, courses, quizzes, modules, attempts, submissions, flagged, recent });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
