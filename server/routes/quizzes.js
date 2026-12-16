const express = require('express');
const router = express.Router();
const { auth, role } = require('../middleware/auth');
const Quiz = require('../models/Quiz');
const Course = require('../models/Course');

function canManage(course, user) {
  return user.role === 'admin' || String(course.faculty) === String(user._id);
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// GET /api/courses/:id/quizzes
router.get('/courses/:id/quizzes', auth, async (req, res) => {
  try {
    const filter = { course: req.params.id };
    if (req.user.role === 'student') filter.published = true;
    const quizzes = await Quiz.find(filter)
      .populate('createdBy', 'name')
      .populate('module', 'title')
      .sort('-createdAt');
    res.json({ quizzes });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST /api/courses/:id/quizzes — faculty/admin create quiz
router.post('/courses/:id/quizzes', auth, role('faculty', 'admin'), async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ error: 'Course not found' });
    if (!canManage(course, req.user)) return res.status(403).json({ error: 'Forbidden' });

    const { title, description, timeLimit, randomize, module: moduleId, questions } = req.body;
    if (!title || !Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({ error: 'Quiz needs a title and at least one question' });
    }
    const clean = questions.map(q => ({
      type: ['mcq', 'truefalse', 'short'].includes(q.type) ? q.type : 'mcq',
      text: q.text,
      options: q.options || [],
      correctAnswer: q.correctAnswer,
      acceptedAnswers: q.acceptedAnswers || [],
      marks: Number(q.marks) || 1,
    }));
    const quiz = await Quiz.create({
      title, description, course: course._id, module: moduleId || undefined,
      timeLimit: Number(timeLimit) || 10, randomize: randomize !== false,
      createdBy: req.user._id, questions: clean,
    });
    res.status(201).json({ quiz });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/quizzes/:id/start — student starts quiz; returns sanitized + randomized questions
router.get('/quizzes/:id/start', auth, role('student'), async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id).populate('course', 'title code');
    if (!quiz || !quiz.published) return res.status(404).json({ error: 'Quiz not available' });

    let questions = quiz.questions.map(q => ({
      _id: q._id, type: q.type, text: q.text, marks: q.marks,
      options: q.type === 'short' ? undefined : q.options,
    }));
    if (quiz.randomize) {
      questions = shuffle(questions);
      questions.forEach(q => { if (q.options) q.options = shuffle(q.options); });
    }
    // Send a fresh attempt record id to bind the session
    res.json({
      quiz: {
        _id: quiz._id, title: quiz.title, description: quiz.description,
        timeLimit: quiz.timeLimit, randomize: quiz.randomize,
        course: quiz.course, questionCount: questions.length,
        totalMarks: quiz.questions.reduce((s, q) => s + (q.marks || 1), 0),
      },
      questions,
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
