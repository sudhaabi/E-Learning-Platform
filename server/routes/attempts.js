const express = require('express');
const router = express.Router();
const { auth, role } = require('../middleware/auth');
const Attempt = require('../models/Attempt');
const Quiz = require('../models/Quiz');
const Course = require('../models/Course');

// POST /api/quizzes/:id/attempts — create an attempt session
router.post('/quizzes/:id/attempts', auth, role('student'), async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz || !quiz.published) return res.status(404).json({ error: 'Quiz not available' });
    // discard any previous unsubmitted attempt for this quiz+student
    await Attempt.deleteMany({ student: req.user._id, quiz: quiz._id, completedAt: null });
    const attempt = await Attempt.create({
      student: req.user._id,
      quiz: quiz._id,
      course: quiz.course,
      maxScore: quiz.questions.reduce((s, q) => s + (q.marks || 1), 0),
      startedAt: new Date(),
    });
    res.status(201).json({ attempt });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

function normalizeText(s) {
  return String(s || '').toLowerCase().trim().replace(/\s+/g, ' ');
}

// POST /api/attempts/:id/submit — submit answers, auto-grade, instant feedback
router.post('/attempts/:id/submit', auth, role('student'), async (req, res) => {
  try {
    const attempt = await Attempt.findById(req.params.id).populate('quiz');
    if (!attempt) return res.status(404).json({ error: 'Attempt not found' });
    if (String(attempt.student) !== String(req.user._id)) return res.status(403).json({ error: 'Forbidden' });
    if (attempt.completedAt) return res.status(400).json({ error: 'Attempt already submitted' });

    const quiz = attempt.quiz;
    const answers = req.body.answers || [];
    const secondsTaken = Number(req.body.timeTaken) || 0;
    const grace = 30; // network tolerance
    if (quiz.timeLimit && secondsTaken > quiz.timeLimit * 60 + grace) {
      return res.status(400).json({ error: 'Time limit exceeded' });
    }

    let score = 0;
    const graded = quiz.questions.map(q => {
      const given = answers.find(a => String(a.question) === String(q._id));
      const answer = given ? given.answer : null;
      let correct = false;
      let marksAwarded = 0;

      if (q.type === 'mcq') {
        correct = answer != null && String(answer) === String(q.correctAnswer);
      } else if (q.type === 'truefalse') {
        correct = ['T', 'F'].includes(answer) && answer === q.correctAnswer;
      } else if (q.type === 'short') {
        const norm = normalizeText(answer);
        correct = (q.acceptedAnswers || []).some(a => normalizeText(a) === norm);
      }
      if (correct) { marksAwarded = q.marks || 1; score += marksAwarded; }
      return { question: q._id, answer, correct, marksAwarded };
    });

    attempt.answers = graded;
    attempt.score = score;
    attempt.timeTaken = secondsTaken;
    attempt.completedAt = new Date();
    await attempt.save();

    res.json({ attempt: attempt.toJSON(), quiz: { title: quiz.title, timeLimit: quiz.timeLimit } });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/attempts/mine — student's attempts with instant feedback (submitted only)
router.get('/attempts/mine', auth, role('student'), async (req, res) => {
  try {
    const attempts = await Attempt.find({ student: req.user._id, completedAt: { $ne: null } })
      .populate('quiz', 'title timeLimit')
      .populate('course', 'title code')
      .sort('-completedAt');
    res.json({ attempts });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/quizzes/:id/attempts — faculty/admin: all attempts for a quiz
router.get('/quizzes/:id/attempts', auth, role('faculty', 'admin'), async (req, res) => {
  try {
    const attempts = await Attempt.find({ quiz: req.params.id })
      .populate('student', 'name email')
      .sort('-completedAt');
    res.json({ attempts });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/attempts/:id — detailed view (owner or faculty/admin)
router.get('/attempts/:id', auth, async (req, res) => {
  try {
    const attempt = await Attempt.findById(req.params.id)
      .populate('quiz')
      .populate('student', 'name email');
    if (!attempt) return res.status(404).json({ error: 'Attempt not found' });
    const isOwner = String(attempt.student._id) === String(req.user._id);
    const isStaff = req.user.role !== 'student';
    if (!isOwner && !isStaff) return res.status(403).json({ error: 'Forbidden' });
    res.json({ attempt });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PATCH /api/attempts/:id/override — faculty/admin manual grade override
router.patch('/attempts/:id/override', auth, role('faculty', 'admin'), async (req, res) => {
  try {
    const attempt = await Attempt.findById(req.params.id);
    if (!attempt) return res.status(404).json({ error: 'Attempt not found' });
    const { overrideScore, overrideNote } = req.body;
    if (overrideScore == null || overrideScore < 0 || overrideScore > attempt.maxScore) {
      return res.status(400).json({ error: `Override must be between 0 and ${attempt.maxScore}` });
    }
    attempt.overrideScore = Number(overrideScore);
    attempt.overrideNote = overrideNote || '';
    attempt.overriddenBy = req.user._id;
    await attempt.save();
    res.json({ attempt });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
