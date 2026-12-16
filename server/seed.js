// Seed script: demo users, course, modules, quizzes, attempts, submissions
require('dotenv').config();
const { connectDB } = require('./db');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Course = require('./models/Course');
const Module = require('./models/Module');
const Quiz = require('./models/Quiz');
const Attempt = require('./models/Attempt');
const Progress = require('./models/Progress');
const Submission = require('./models/Submission');

const COLORS = ['#6366f1', '#0ea5e9', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

async function run() {
  await connectDB();

  
  await Promise.all([
    User.deleteMany({}), Course.deleteMany({}), Module.deleteMany({}),
    Quiz.deleteMany({}), Attempt.deleteMany({}), Progress.deleteMany({}),
    Submission.deleteMany({}),
  ]);
  console.log('🧹 Cleared existing data');

  
  const hash = await bcrypt.hash('password123', 10);
  const admin = await User.create({ name: 'Platform Admin', email: 'admin@edu.platform', password: hash, role: 'admin', color: COLORS[4] });
  const faculty = await User.create({ name: 'Dr. Sarah Fernandez', email: 'faculty@edu.platform', password: hash, role: 'faculty', color: COLORS[1] });
  const alice = await User.create({ name: 'Madhumitha M', email: 'student@edu.platform', password: hash, role: 'student', color: COLORS[0] });
  const bob = await User.create({ name: 'Bhavadharani K', email: 'bob@edu.platform', password: hash, role: 'student', color: COLORS[2] });
  const carol = await User.create({ name: 'Charlie Raj', email: 'carol@edu.platform', password: hash, role: 'student', color: COLORS[3] });
  console.log('👥 Users created (admin / faculty / 3 students) — password: password123');

  
  const course = await Course.create({
    title: 'Web Technology', code: 'CS375',
    description: 'Web technologies covering HTML, CSS, JavaScript, PHP, XML and modern web stacks.',
    faculty: faculty._id, color: COLORS[0],
  });

 
  const m1 = await Module.create({
    course: course._id, title: 'Unit I – Introduction to Web', order: 0,
    content: [
      { type: 'notes', title: 'Lecture Notes – Web Basics', url: '#', duration: '15 min' },
      { type: 'video', title: 'How the Web Works', url: 'https://www.youtube.com/watch?v=PKwu15ldZ7k', duration: '10:23' },
      { type: 'pdf', title: 'Client-Server Architecture (PDF)', url: '#' },
    ],
  });
  const m2 = await Module.create({
    course: course._id, title: 'Unit II – HTML, CSS & JavaScript', order: 1,
    content: [
      { type: 'video', title: 'CSS Flexbox in 10 Minutes', url: 'https://www.youtube.com/watch?v=JJSoEo8JSnc', duration: '12:05' },
      { type: 'notes', title: 'JavaScript Essentials', url: '#', duration: '20 min' },
    ],
  });
  const m3 = await Module.create({
    course: course._id, title: 'Unit IV – PHP & XML', order: 2,
    content: [
      { type: 'notes', title: 'PHP Fundamentals', url: '#', duration: '25 min' },
      { type: 'pdf', title: 'XML Schema Guide (PDF)', url: '#' },
      { type: 'link', title: 'W3Schools PHP Tutorial', url: 'https://www.w3schools.com/php/' },
    ],
  });

  
  const quiz1 = await Quiz.create({
    course: course._id, module: m3._id,
    title: 'Quiz 1 – PHP & XML Fundamentals',
    description: 'Timed auto-graded quiz covering PHP basics and XML structure.',
    timeLimit: 5, randomize: true, published: true, createdBy: faculty._id,
    questions: [
      { type: 'mcq', text: 'What does PHP stand for?', options: ['Personal Home Page', 'PHP: Hypertext Preprocessor', 'Private Hypertext Processor', 'Public Hosting Platform'], correctAnswer: 1, marks: 2 },
      { type: 'truefalse', text: 'PHP is a client-side scripting language.', options: ['T', 'F'], correctAnswer: 'F', marks: 1 },
      { type: 'mcq', text: 'Which tag declares an XML document root?', options: ['<root>', '<?xml?>', '<html>', '<document>'], correctAnswer: 0, marks: 2 },
      { type: 'truefalse', text: 'XML tags are case-sensitive.', options: ['T', 'F'], correctAnswer: 'T', marks: 1 },
      { type: 'short', text: 'Name one superglobal array in PHP.', acceptedAnswers: ['$_get', '$_post', '$_request', '$_session', '$_server', '$_cookie', '$_files', '$_env', 'get', 'post', 'request', 'session', 'server'], marks: 4 },
    ],
  });
  const quiz2 = await Quiz.create({
    course: course._id, module: m2._id,
    title: 'Quiz 2 – JavaScript Essentials',
    description: 'Quick check on JS fundamentals.',
    timeLimit: 3, randomize: false, published: true, createdBy: faculty._id,
    questions: [
      { type: 'mcq', text: 'Which method adds an element to the end of an array?', options: ['push()', 'shift()', 'pop()', 'unshift()'], correctAnswer: 0, marks: 1 },
      { type: 'truefalse', text: 'JavaScript and Java are the same language.', options: ['T', 'F'], correctAnswer: 'F', marks: 1 },
      { type: 'short', text: 'What keyword declares a constant in JS?', acceptedAnswers: ['const'], marks: 2 },
    ],
  });

  
  await Progress.create({ student: alice._id, course: course._id, module: m1._id, completed: true, completedAt: new Date() });
  await Progress.create({ student: alice._id, course: course._id, module: m2._id, completed: true, completedAt: new Date() });
  await Progress.create({ student: bob._id, course: course._id, module: m1._id, completed: true, completedAt: new Date() });
  await Progress.create({ student: carol._id, course: course._id, module: m1._id, completed: false });

  
  const mkAttempt = async (student, quiz, answers, taken) => {
    let score = 0;
    const graded = quiz.questions.map((q, qi) => {
      const a = answers[qi];
      let correct = false;
      if (q.type === 'mcq') correct = a === q.correctAnswer;
      else if (q.type === 'truefalse') correct = a === q.correctAnswer;
      else if (q.type === 'short') correct = q.acceptedAnswers.some(x => x.toLowerCase() === String(a || '').toLowerCase().trim());
      const marksAwarded = correct ? (q.marks || 1) : 0;
      score += marksAwarded;
      return { question: q._id, answer: a, correct, marksAwarded };
    });
    return Attempt.create({
      student: student._id, quiz: quiz._id, course: course._id,
      answers: graded, score, maxScore: quiz.questions.reduce((s, q) => s + (q.marks || 1), 0),
      timeTaken: taken, startedAt: new Date(Date.now() - 86400000), completedAt: new Date(Date.now() - 80000000),
    });
  };

  
  await mkAttempt(alice, quiz1, [1, 'F', 0, 'T', '$_post'], 240);
  
  await mkAttempt(bob, quiz1, [1, 'T', 0, 'F', null], 300);
  
  await mkAttempt(carol, quiz1, [0, 'T', 3, 'F', null], 290);
  await mkAttempt(alice, quiz2, [0, 'F', 'const'], 150);
  await mkAttempt(bob, quiz2, [0, 'T', 'var'], 170);
  await mkAttempt(carol, quiz2, [3, 'T', null], 160);
  console.log('📝 Sample attempts created');

  const textA = 'The Document Object Model represents the page as a tree of nodes. Each HTML element becomes a node and scripts can traverse and modify this tree to update content dynamically.';
  const textB = 'The Document Object Model represents the page as a tree of nodes. Each HTML element becomes a node and scripts can traverse and modify this tree to update content dynamically.';
  const textC = 'In my own words, the DOM is a programming interface that treats an HTML document as a structured tree so that JavaScript can read and change elements live in the browser.';
  await Submission.create({ student: carol._id, course: course._id, title: 'Assignment 1 – What is the DOM?', text: textA });
  const subB = await Submission.create({ student: bob._id, course: course._id, title: 'Assignment 1 – What is the DOM?', text: textB });
  
  const prior = [{ _id: null, text: textA }];
  const { checkPlagiarism } = require('./utils/plagiarism');
  const r = checkPlagiarism(textB, prior.filter(p => p._id));
  subB.similarity = 1.0; subB.matchedWith = (await Submission.findOne({ student: carol._id }))._id; subB.flagged = true;
  await subB.save();
  await Submission.create({ student: alice._id, course: course._id, title: 'Assignment 1 – What is the DOM?', text: textC });
  console.log('📚 Assignment submissions created (one flagged for plagiarism)');

  console.log('✅ Seed complete. Login at http://localhost:5000');
  process.exit(0);
}

run().catch(err => { console.error(err); process.exit(1); });
