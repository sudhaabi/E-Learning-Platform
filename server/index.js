const express = require('express');
const path = require('path');
const cors = require('cors');
const { connectDB } = require('./db');
const authRoutes = require('./routes/auth');
const courseRoutes = require('./routes/courses');
const quizRoutes = require('./routes/quizzes');
const attemptRoutes = require('./routes/attempts');
const analyticsRoutes = require('./routes/analytics');
const adminRoutes = require('./routes/admin');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));


const clientDir = path.join(__dirname, '..', 'client');
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));


const noCache = (req, res, next) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
  next();
};
app.use('/js', noCache, express.static(path.join(clientDir, 'js')));

app.get('/styles.css', noCache, (req, res) => res.sendFile(path.join(clientDir, 'styles.css')));

app.get('/api/health', (req, res) => res.json({ ok: true, time: new Date(), db: require('mongoose').connection.readyState === 1 ? 'connected' : 'disconnected' }));
app.use('/api/auth', authRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api', quizRoutes);      // /api/courses/:id/quizzes, /api/quizzes/:id/start
app.use('/api', attemptRoutes);   // /api/quizzes/:id/attempts, /api/attempts/...
app.use('/api/analytics', analyticsRoutes);
app.use('/api/admin', adminRoutes);


app.use(express.static(clientDir));
app.get('*', (req, res) => res.sendFile(path.join(clientDir, 'index.html')));

app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`🚀 E-Learning Platform running at http://localhost:${PORT}`);
    console.log(`📊 MongoDB: ${process.env.MONGO_URI || 'mongodb://localhost:27017/elearning'}`);
    console.log(`🔑 Seed accounts: admin@edu.platform / student@edu.platform / faculty@edu.platform (passwords in README)`);

    
    if (!process.env.NO_OPEN) {
      const url = `http://localhost:${PORT}`;
      try {
        const { exec } = require('child_process');
        const cmd = process.platform === 'win32' ? `start "" "${url}"` : process.platform === 'darwin' ? `open "${url}"` : `xdg-open "${url}"`;
        exec(cmd);
        console.log(`🌐 Opening browser → ${url}`);
      } catch { /* non-fatal */ }
    }
  });
}).catch(err => {
  console.error('❌ Failed to start:', err.message);
  process.exit(1);
});


process.on('uncaughtException', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error('\n❌ Port 5000 already in use — another server instance is already running!');
    console.error('   → Just open http://localhost:5000 in your browser (it\'s already up)');
    console.error('   → Or close the other terminal/server, then run again\n');
    process.exit(1);
  }
  throw err;
});
