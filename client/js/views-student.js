/* ============ Student views ============ */

/* Aggregate helper: courses + progress + quizzes + modules */
async function fetchStudentData() {
  const { courses } = await API.get('/api/courses');
  const { attempts } = await API.get('/api/attempts/mine');
  const enriched = [];
  for (const c of courses) {
    const detail = await API.get(`/api/courses/${c._id}`);
    const { quizzes } = await API.get(`/api/courses/${c._id}/quizzes`);
    enriched.push({
      ...c,
      modules: detail.modules,
      progress: detail.progress,
      quizzes,
    });
  }
  return { courses: enriched, attempts };
}

/* ---------- Student Dashboard ---------- */
async function viewStudentDashboard() {
  shell('student', '#/student', [{ label: 'Dashboard' }]);
  const view = document.getElementById('view');
  view.innerHTML = `<div class="loading-page"><div><div class="spinner"></div><p>Loading your dashboard…</p></div></div>`;

  const { courses, attempts } = await fetchStudentData();
  const u = store.user;

  const totalModules = courses.reduce((s, c) => s + c.modules.length, 0);
  const completedModules = courses.reduce((s, c) => s + (c.progress?.completedModules || 0), 0);
  const submittedAttempts = attempts.filter(a => a.completedAt);
  const avgScore = submittedAttempts.length
    ? Math.round(submittedAttempts.reduce((s, a) => s + pctOf(a.effectiveScore ?? a.score, a.maxScore), 0) / submittedAttempts.length)
    : 0;

  const upcoming = courses.flatMap(c => c.quizzes.map(q => ({ ...q, course: c })));
  const recent = submittedAttempts.slice(0, 5);
  const continueLearning = courses.filter(c => (c.progress?.percent || 0) > 0 && (c.progress?.percent || 0) < 100);

  view.innerHTML = `
    <div class="hero-banner">
      <div>
        <h1>Welcome back, ${esc(u.name.split(' ')[0])}</h1>
        <div class="hero-sub">Let's continue your learning journey today</div>
      </div>
      <div class="page-actions">
        <button class="btn btn-secondary" onclick="location.hash='#/student/courses'">${icon('book-open', 15)} Browse Courses</button>
      </div>
    </div>

    <div class="grid cols-4 mb24">
      ${statCard({ icon: 'book-open', tint: '#4F46E5', num: courses.length, label: 'Enrolled Courses' })}
      ${statCard({ icon: 'check-circle', tint: '#059669', num: completedModules, label: 'Completed Modules' })}
      ${statCard({ icon: 'timer', tint: '#0284C7', num: submittedAttempts.length, label: 'Quizzes Attempted' })}
      ${statCard({ icon: 'percent', tint: '#D97706', num: avgScore + '%', label: 'Average Score' })}
    </div>

    <h3 style="font-size:16px;font-weight:800;margin:0 0 14px">Continue Learning</h3>
    ${continueLearning.length ? `<div class="grid cols-3 mb24">${continueLearning.slice(0, 6).map(c => courseCardHtml(c, true)).join('')}</div>`
      : `<div class="mb24">${emptyState({ icon: 'compass', title: 'Pick up where you left off', text: 'No courses in progress — start any course below.', action: '<a class="btn btn-primary" href="#/student/courses">Browse courses</a>' })}</div>`}

    <div class="grid" style="grid-template-columns: 1.6fr 1fr; align-items:start" id="dashCols">
      <div>
        <div class="flex-between mb16">
          <h3 style="font-size:16px;font-weight:800">Recent Quiz Results</h3>
          <a href="#/student/results" class="small" style="font-weight:600">View all →</a>
        </div>
        ${recent.length ? `
        <div class="card table-wrap"><table class="table">
          <thead><tr><th>Quiz</th><th>Course</th><th>Completed</th><th>Score</th></tr></thead>
          <tbody>${recent.map(a => {
            const pct = pctOf(a.effectiveScore ?? a.score, a.maxScore);
            return `<tr>
              <td class="cell-title">${esc(a.quiz?.title || 'Quiz')}</td>
              <td>${esc(a.course?.title || '')}</td>
              <td class="text-3">${timeAgo(a.completedAt)}</td>
              <td>${badge(pct + '%', pct >= 70 ? 'success' : pct >= 40 ? 'warning' : 'danger')}${a.overrideScore != null ? ' ' + badge('overridden', 'warning') : ''}</td>
            </tr>`;
          }).join('')}</tbody>
        </table></div>` : emptyState({ icon: 'award', title: 'No quiz results yet', text: 'Attempt a quiz and your scores will appear here with instant feedback.' })}
      </div>

      <div>
        <div class="chart-box mb16">
          <h4>Learning Progress</h4>
          <div class="csub">Module completion by course</div>
          ${courses.length ? courses.map(c => barRow(c.title, c.progress?.percent || 0, '#4F46E5')).join('') : '<div class="text-3 small">No data yet</div>'}
        </div>
        <div class="chart-box">
          <h4>Available Quizzes</h4>
          <div class="csub">Ready to attempt</div>
          ${upcoming.length ? upcoming.slice(0, 4).map(q => `
            <div class="list-row">
              <div class="lr-info">
                <div class="lr-name truncate">${esc(q.title)}</div>
                <div class="lr-meta">${esc(q.course?.code || '')} · ⏱ ${q.timeLimit} min · ❓ ${q.questionCount}</div>
              </div>
              <button class="btn btn-primary btn-sm" onclick="startQuiz('${q._id}')">Start</button>
            </div>`).join('') : '<div class="text-3 small">No quizzes published yet</div>'}
        </div>
      </div>
    </div>

    <h3 style="font-size:16px;font-weight:800;margin:28px 0 14px">Quick Actions</h3>
    <div class="flex flex-wrap">
      <button class="btn btn-primary" onclick="location.hash='#/student/courses'">${icon('book-open', 15)} My Courses</button>
      <button class="btn btn-secondary" onclick="location.hash='#/student/quizzes'">${icon('timer', 15)} Available Quizzes</button>
      <button class="btn btn-secondary" onclick="location.hash='#/student/results'">${icon('award', 15)} My Results</button>
      <button class="btn btn-secondary" onclick="location.hash='#/student/progress'">${icon('trending-up', 15)} My Progress</button>
    </div>`;
  makeResponsiveDash();
}

function makeResponsiveDash() {
  responsiveCols('dashCols', 'minmax(0,1.6fr) minmax(0,1fr)', 820);
}

function starsHtml(rating = 4.5) {
  const full = Math.round(rating);
  let out = '<span class="stars">';
  for (let i = 1; i <= 5; i++) {
    out += i <= full ? icon('star', 13) : '<span class="star-off">' + icon('star', 13) + '</span>';
  }
  return out + '</span>';
}

function courseCardHtml(c, withProgress = false) {
  const pct = c.progress?.percent || 0;
  const hours = Math.max(1, Math.round(c.modules.length * 1.5));
  return `<div class="course-card" onclick="location.hash='#/student/course/${c._id}'">
    <div class="cc-thumb" style="background:linear-gradient(130deg, ${c.color}, ${c.color}CC)">
      <span class="thumb-level">${c.progress?.percent > 0 ? 'In Progress' : 'Beginner'}</span>
      <span class="thumb-ico">${icon('graduation-cap', 90)}</span>
      <span class="thumb-code">${esc(c.code)}</span>
    </div>
    <div class="cc-body">
      <div class="cc-partner">Department of Computer Science &amp; Engineering</div>
      <div class="cc-title">${esc(c.title)}</div>
      <div class="cc-instructor">${esc(c.faculty?.name || '')}</div>
      <div class="cc-meta">
        <span class="flex">${icon('layers', 13)} ${c.modules.length} modules</span>
        <span class="flex">${icon('clock', 13)} ${hours}h</span>
        <span class="cc-rating">${starsHtml(4.5)} 4.5</span>
      </div>
      ${withProgress ? `<div class="mt16">${progressLabel(pct)}</div>` : ''}
    </div>
    ${withProgress ? `<div class="cc-foot flex-between">
      <span class="small text-3">${c.quizzes.length} quizzes</span>
      <span class="btn btn-primary btn-sm">${pct > 0 ? 'Continue' : 'Enroll'} ${icon('chevron-right', 14)}</span>
    </div>` : ''}
  </div>`;
}

/* ---------- My Courses ---------- */
async function viewStudentCourses(query = '') {
  shell('student', '#/student/courses', [{ label: 'My Courses' }]);
  const view = document.getElementById('view');
  view.innerHTML = `<div class="loading-page"><div><div class="spinner"></div></div></div>`;
  const { courses } = await fetchStudentData();
  const q = (query || '').trim().toLowerCase();
  const filtered = q
    ? courses.filter(c => (c.title + ' ' + c.code + ' ' + (c.faculty?.name || '')).toLowerCase().includes(q))
    : courses;
  view.innerHTML = `
    <div class="page-head">
      <div><h1>My Courses</h1><div class="page-sub">Access content, attempt quizzes and track your progress</div></div>
    </div>
    ${q ? `<div class="toolbar"><div class="search-box" style="max-width:none;flex:1"><span class="search-ico">${icon('search', 16)}</span><input class="input" id="courseSearch" placeholder="Search courses…" value="${esc(query)}"/></div></div>` : ''}
    ${filtered.length ? `<div class="grid cols-3">${filtered.map(c => courseCardHtml(c, true)).join('')}</div>`
      : emptyState({ icon: q ? 'search' : 'book-open', title: q ? 'No matching courses' : 'No courses yet', text: q ? `Nothing matches "${esc(query)}". Try a different search.` : 'Faculty will publish courses here soon.' })}`;
  if (q) {
    const si = document.getElementById('courseSearch');
    si.focus();
    si.addEventListener('input', () => {
      const v = si.value.trim().toLowerCase();
      document.querySelectorAll('.course-card').forEach(card => {
        card.style.display = (!v || card.textContent.toLowerCase().includes(v)) ? '' : 'none';
      });
    });
  }
}

/* ---------- Learning Materials ---------- */
async function viewStudentMaterials() {
  shell('student', '#/student/materials', [{ label: 'Learning Materials' }]);
  const view = document.getElementById('view');
  view.innerHTML = `<div class="loading-page"><div><div class="spinner"></div></div></div>`;
  const { courses } = await fetchStudentData();
  const icons = { video: ['video', 'ci-video'], pdf: ['file-text', 'ci-pdf'], notes: ['file', 'ci-notes'], link: ['link', 'ci-link'] };
  const items = courses.flatMap(c => c.modules.map(m => ({ course: c, module: m })));
  view.innerHTML = `
    <div class="page-head">
      <div><h1>Learning Materials</h1><div class="page-sub">All course content in one place</div></div>
    </div>
    ${items.length ? items.map(({ course, module }) => `
      <div class="module-item">
        <div class="module-head" onclick="this.parentElement.classList.toggle('open')">
          <div class="m-num">${icon('layers', 15)}</div>
          <h4>${esc(module.title)}</h4>
          <div class="m-meta">${esc(course.code)} · ${esc(course.title)} · ${module.content.length} items</div>
          <span class="m-chevron">${icon('chevron-down', 18)}</span>
        </div>
        <div class="module-body">
          ${module.content.map(ci => { const [ic, cls] = icons[ci.type] || icons.notes; return `
            <div class="content-item">
              <div class="ci-icon ${cls}">${icon(ic, 17)}</div>
              <div><div class="ci-title">${esc(ci.title)}</div>${ci.duration ? `<div class="ci-dur">${esc(ci.duration)}</div>` : ''}</div>
              ${ci.url && ci.url !== '#' ? `<a class="btn btn-secondary btn-sm ci-open" href="${esc(ci.url)}" target="_blank" rel="noopener">Open ${icon('external-link', 13)}</a>` : badge('In class', 'gray')}
            </div>`; }).join('') || '<div class="text-3 small">No content yet</div>'}
          <button class="btn btn-primary btn-sm mt16" onclick="completeModule('${module._id}','${course._id}')">Mark module complete</button>
        </div>
      </div>`).join('')
    : emptyState({ icon: 'file-text', title: 'No materials yet', text: 'Your faculty has not published any content yet.' })}`;
}

async function completeModule(moduleId, courseId) {
  await API.post(`/api/courses/progress/${moduleId}/complete`);
  toast('Module marked complete ✓', 'success');
  viewStudentMaterials();
}

/* ---------- Available Quizzes ---------- */
async function viewStudentQuizzes() {
  shell('student', '#/student/quizzes', [{ label: 'Available Quizzes' }]);
  const view = document.getElementById('view');
  view.innerHTML = `<div class="loading-page"><div><div class="spinner"></div></div></div>`;
  const { courses, attempts } = await fetchStudentData();
  const all = courses.flatMap(c => c.quizzes.map(q => ({ ...q, course: c })));
  view.innerHTML = `
    <div class="page-head">
      <div><h1>Available Quizzes</h1><div class="page-sub">Timed, auto-graded quizzes — results are instant</div></div>
    </div>
    ${all.length ? `<div class="grid cols-2">${all.map(q => {
      const mine = attempts.filter(a => String(a.quiz?._id) === String(q._id));
      const best = mine.length ? Math.max(...mine.map(a => pctOf(a.effectiveScore ?? a.score, a.maxScore))) : null;
      return `<div class="quiz-card">
        <div class="qc-top">
          <div><div class="qc-title">${esc(q.title)}</div><div class="qc-desc">${esc(q.description || '')}</div></div>
          ${best != null ? badge('Best: ' + best + '%', 'success', true) : ''}
        </div>
        <div class="quiz-meta">
          <span class="flex">${icon('clock', 14)} <b>${q.timeLimit} min</b></span>
          <span class="flex">${icon('list-checks', 14)} <b>${q.questionCount}</b> questions</span>
          <span class="flex">${icon('target', 14)} <b>${q.totalMarks}</b> marks</span>
          <span class="flex">${icon('refresh-cw', 14)} ${q.randomize ? 'Randomized' : 'Fixed order'}</span>
        </div>
        <div class="small text-3">${esc(q.course?.title || '')} (${esc(q.course?.code || '')})</div>
        <div class="flex">
          <button class="btn btn-primary" onclick="startQuiz('${q._id}')">${mine.length ? 'Retake Quiz' : 'Start Quiz'}</button>
          ${mine.length ? `<button class="btn btn-secondary" onclick="location.hash='#/student/results'">View results</button>` : ''}
        </div>
      </div>`;
    }).join('')}</div>`
    : emptyState({ icon: 'timer', title: 'No quizzes available', text: 'Your faculty has not published any quizzes yet.' })}`;
}

/* ---------- My Results ---------- */
async function viewStudentResults() {
  shell('student', '#/student/results', [{ label: 'My Results' }]);
  const view = document.getElementById('view');
  view.innerHTML = `<div class="loading-page"><div><div class="spinner"></div></div></div>`;
  const { attempts } = await API.get('/api/attempts/mine');
  const submitted = attempts.filter(a => a.completedAt);
  view.innerHTML = `
    <div class="page-head">
      <div><h1>My Results</h1><div class="page-sub">All quiz attempts with instant feedback</div></div>
    </div>
    ${submitted.length ? `
    <div class="card table-wrap"><table class="table">
      <thead><tr><th>Quiz</th><th>Course</th><th>Completed</th><th>Time taken</th><th>Score</th><th></th></tr></thead>
      <tbody>${submitted.map(a => {
        const pct = pctOf(a.effectiveScore ?? a.score, a.maxScore);
        return `<tr>
          <td class="cell-title">${esc(a.quiz?.title || '')}</td>
          <td>${esc(a.course?.title || '')}<div class="cell-sub">${esc(a.course?.code || '')}</div></td>
          <td class="text-3">${timeAgo(a.completedAt)}</td>
          <td>${Math.floor(a.timeTaken / 60)}m ${a.timeTaken % 60}s</td>
          <td>${badge(pct + '%', pct >= 70 ? 'success' : pct >= 40 ? 'warning' : 'danger')} ${a.overrideScore != null ? badge('overridden', 'warning') : ''}</td>
          <td><div class="row-actions"><button class="btn btn-secondary btn-sm" onclick="location.hash='#/student/result/${a._id}'">Review ${icon('chevron-right', 14)}</button></div></td>
        </tr>`;
      }).join('')}</tbody>
    </table></div>`
    : emptyState({ icon: 'award', title: 'No results yet', text: 'Attempt a quiz and your scores will appear here.' })}`;
}

/* ---------- My Progress ---------- */
async function viewStudentProgress() {
  shell('student', '#/student/progress', [{ label: 'My Progress' }]);
  const view = document.getElementById('view');
  view.innerHTML = `<div class="loading-page"><div><div class="spinner"></div></div></div>`;
  const { courses, attempts } = await fetchStudentData();
  const overall = courses.length ? Math.round(courses.reduce((s, c) => s + (c.progress?.percent || 0), 0) / courses.length) : 0;
  const trend = courses.map(c => ({ label: c.code, y: c.progress?.percent || 0 }));
  view.innerHTML = `
    <div class="page-head">
      <div><h1>My Progress</h1><div class="page-sub">Track your learning journey across all courses</div></div>
    </div>
    <div class="grid cols-3 mb24">
      ${statCard({ icon: 'target', tint: '#4F46E5', num: overall + '%', label: 'Overall Completion' })}
      ${statCard({ icon: 'list-checks', tint: '#059669', num: courses.reduce((s, c) => s + (c.progress?.completedModules || 0), 0), label: 'Modules Done' })}
      ${statCard({ icon: 'history', tint: '#0284C7', num: attempts.filter(a => a.completedAt).length, label: 'Quizzes Done' })}
    </div>
    <div class="grid" style="grid-template-columns: 1fr 1fr" id="progCols">
      <div class="chart-box">
        <h4>Course Completion</h4>
        <div class="csub">Percentage of modules completed per course</div>
        ${courses.length ? courses.map(c => barRow(c.title, c.progress?.percent || 0)).join('') : '<div class="text-3 small">No data yet</div>'}
      </div>
      <div class="chart-box">
        <h4>Completion by Course</h4>
        <div class="csub">Visual overview</div>
        ${lineChart(trend)}
      </div>
    </div>
    <h3 style="font-size:15px;font-weight:700;margin:26px 0 14px">Module Breakdown</h3>
    ${courses.length ? courses.map(c => `
      <div class="card mb16">
        <div class="card-header"><div><h3>${esc(c.title)}</h3><div class="card-sub">${esc(c.code)}</div></div>${badge((c.progress?.percent || 0) + '%', (c.progress?.percent || 0) >= 70 ? 'success' : 'primary')}</div>
        <div class="card-body flush">
          ${c.modules.map((m, i) => {
            const done = (c.progress?.rows || []).find(r => String(r.module) === String(m._id))?.completed;
            return `<div class="list-row">
              <div class="m-num ${done ? 'done' : ''}" style="width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-size:12px;font-weight:700;${done ? 'background:var(--success);color:#fff' : 'background:var(--primary-light);color:var(--primary-darker)'}">${done ? '✓' : i + 1}</div>
              <div class="lr-info"><div class="lr-name">${esc(m.title)}</div><div class="lr-meta">${m.content.length} content items</div></div>
              ${done ? badge('Completed', 'success', true) : badge('Not started', 'gray')}
            </div>`;
          }).join('') || '<div class="card-body text-3 small">No modules</div>'}
        </div>
      </div>`).join('') : emptyState({ icon: 'trending-up', title: 'No progress data', text: 'Start a course to see your progress here.' })}`;
  const pc = document.getElementById('progCols');
  if (pc) responsiveCols('progCols', 'minmax(0,1fr) minmax(0,1fr)', 700);
}

/* ---------- Profile ---------- */
function viewStudentProfile() {
  shell('student', '#/student/profile', [{ label: 'Profile' }]);
  const view = document.getElementById('view');
  const u = store.user;
  view.innerHTML = `
    <div class="page-head">
      <div><h1>Profile</h1><div class="page-sub">Your account information</div></div>
    </div>
    <div class="grid" style="grid-template-columns: 340px 1fr" id="profCols">
      <div class="card"><div class="card-body" style="text-align:center;padding:32px 20px">
        <div class="avatar lg" style="background:${u.color || '#4F46E5'};margin:0 auto 14px">${esc(initials(u.name))}</div>
        <h2 style="font-size:18px">${esc(u.name)}</h2>
        <div class="text-3 small mt8">${esc(u.email)}</div>
        <div class="mt16"><span class="role-badge role-${u.role}">${u.role}</span></div>
      </div></div>
      <div class="card"><div class="card-header"><h3>Account Details</h3></div>
        <div class="card-body kv-table">
          <div class="kv"><span class="k">Full name</span><span class="v">${esc(u.name)}</span></div>
          <div class="kv"><span class="k">Email</span><span class="v">${esc(u.email)}</span></div>
          <div class="kv"><span class="k">Role</span><span class="v" style="text-transform:capitalize">${u.role}</span></div>
          <div class="kv"><span class="k">Member since</span><span class="v">${u.createdAt ? new Date(u.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}</span></div>
          <div class="kv"><span class="k">User ID</span><span class="v text-3">${esc(u._id)}</span></div>
        </div>
      </div>
    </div>`;
  const pc = document.getElementById('profCols');
  if (pc) { const check = () => pc.style.gridTemplateColumns = window.innerWidth < 980 ? '1fr' : '340px 1fr'; check(); window.addEventListener('resize', check); }
}

/* ---------- Course detail ---------- */
async function viewCourse(id) {
  shell('student', '#/student/courses', [{ label: 'My Courses', href: '#/student/courses' }, { label: 'Course' }]);
  const view = document.getElementById('view');
  view.innerHTML = `<div class="loading-page"><div><div class="spinner"></div></div></div>`;
  const [{ course, modules, quizzes, progress }, { attempts }, { submissions }] = await Promise.all([
    API.get(`/api/courses/${id}`),
    API.get('/api/attempts/mine'),
    API.get(`/api/courses/${id}/assignments`),
  ]);
  const doneSet = new Set((progress?.rows || []).filter(r => r.completed).map(r => String(r.module)));
  const icons = { video: ['video', 'ci-video'], pdf: ['file-text', 'ci-pdf'], notes: ['file', 'ci-notes'], link: ['link', 'ci-link'] };

  view.innerHTML = `
    <a class="btn btn-ghost btn-sm mb16" href="#/student/courses" style="padding-left:0">${icon('arrow-left', 15)} Back to courses</a>
    <div class="course-hero">
      <div class="ch-code">${esc(course.code)}</div>
      <h1>${esc(course.title)}</h1>
      <div class="ch-desc">${esc(course.description || '')}</div>
      <div class="ch-meta">
        <span class="flex">${icon('layers', 15)} ${modules.length} modules</span>
        <span class="flex">${icon('timer', 15)} ${quizzes.length} quizzes</span>
        <span class="flex">${icon('user', 15)} ${esc(course.faculty?.name || 'Instructor')}</span>
      </div>
      ${progress ? `<div class="ch-progress">${progressLabel(progress.percent)}<div class="small mt8" style="color:rgba(255,255,255,.75)">${progress.completedModules}/${progress.totalModules} modules completed</div></div>` : ''}
    </div>

    <div class="tabs">
      <button class="tab active" data-tab="content">${icon('layers', 15)} Course Content</button>
      <button class="tab" data-tab="quizzes">${icon('timer', 15)} Quizzes</button>
      <button class="tab" data-tab="assignments">${icon('send', 15)} Assignments</button>
    </div>

    <div class="tab-panel" data-panel="content">
    <h3 style="font-size:15px;font-weight:700;margin:0 0 14px">Course Content</h3>
    ${modules.length ? modules.map((m, i) => `
      <div class="module-item">
        <div class="module-head" onclick="this.parentElement.classList.toggle('open')">
          <div class="m-num ${doneSet.has(String(m._id)) ? 'done' : ''}">${doneSet.has(String(m._id)) ? '✓' : i + 1}</div>
          <h4>${esc(m.title)}</h4>
          <div class="m-meta">${m.content.length} items · ${doneSet.has(String(m._id)) ? 'Completed' : 'Not completed'}</div>
          <span class="m-chevron">${icon('chevron-down', 18)}</span>
        </div>
        <div class="module-body">
          ${m.content.map(ci => { const [ic, cls] = icons[ci.type] || icons.notes; return `
            <div class="content-item">
              <div class="ci-icon ${cls}">${icon(ic, 17)}</div>
              <div><div class="ci-title">${esc(ci.title)}</div>${ci.duration ? `<div class="ci-dur">${esc(ci.duration)}</div>` : ''}</div>
              ${ci.url && ci.url !== '#' ? `<a class="btn btn-secondary btn-sm ci-open" href="${esc(ci.url)}" target="_blank" rel="noopener">Open ${icon('external-link', 13)}</a>` : badge('In class', 'gray')}
            </div>`; }).join('')}
          ${doneSet.has(String(m._id))
            ? `<div class="mt16">${badge('✓ Module completed', 'success')}</div>`
            : `<button class="btn btn-primary btn-sm mt16" onclick="completeModule('${m._id}','${course._id}')">Mark module complete</button>`}
        </div>
      </div>`).join('')
    : emptyState({ icon: 'layers', title: 'No modules yet', text: 'Your faculty has not added any modules to this course.' })}
    </div>

    <div class="tab-panel" data-panel="quizzes" hidden>
    <h3 style="font-size:15px;font-weight:700;margin:0 0 14px">Quizzes</h3>
    ${quizzes.length ? `<div class="grid cols-2">${quizzes.map(q => {
      const mine = attempts.filter(a => String(a.quiz?._id) === String(q._id));
      const best = mine.length ? Math.max(...mine.map(a => pctOf(a.effectiveScore ?? a.score, a.maxScore))) : null;
      return `<div class="quiz-card">
        <div class="qc-top"><div class="qc-title">${esc(q.title)}</div>${best != null ? badge('Best: ' + best + '%', 'success', true) : ''}</div>
        <div class="qc-desc">${esc(q.description || '')}</div>
        <div class="quiz-meta">
          <span class="flex">${icon('clock', 14)} <b>${q.timeLimit} min</b></span>
          <span class="flex">${icon('list-checks', 14)} <b>${q.questionCount}</b> questions</span>
          <span class="flex">${icon('target', 14)} <b>${q.totalMarks}</b> marks</span>
        </div>
        <div class="flex">
          <button class="btn btn-primary" onclick="startQuiz('${q._id}')">${mine.length ? 'Retake Quiz' : 'Start Quiz'}</button>
          ${mine.length ? `<button class="btn btn-secondary" onclick="location.hash='#/student/result/${mine[0]._id}'">Last result</button>` : ''}
        </div>
      </div>`;
    }).join('')}</div>` : emptyState({ icon: 'timer', title: 'No quizzes published', text: 'Check back later for quizzes in this course.' })}

    </div>

    <div class="tab-panel" data-panel="assignments" hidden>
    <h3 style="font-size:15px;font-weight:700;margin:0 0 14px">Assignments <span class="text-3" style="font-weight:400">(plagiarism-aware)</span></h3>
    <div class="card"><div class="card-body">
      <form id="subForm">
        <div class="form-row">
          <div class="field"><label>Assignment title <span class="req">*</span></label><input class="input" name="title" required placeholder="e.g. Assignment 1 – What is the DOM?"/></div>
        </div>
        <div class="field"><label>Your answer <span class="req">*</span></label><textarea class="textarea" name="text" rows="4" required placeholder="Write your answer here…" style="resize:vertical"></textarea></div>
        <button class="btn btn-primary" type="submit">${icon('send', 15)} Submit assignment</button>
        <span class="text-3 small"> Submissions are checked for similarity against previous attempts.</span>
      </form>
      ${submissions.length ? `<div class="mt16">${submissions.map(s => `
        <div class="list-row">
          <div class="lr-info">
            <div class="lr-name">${esc(s.title)}</div>
            <div class="lr-meta">${timeAgo(s.createdAt)} · similarity: <b style="color:${s.similarity >= 0.5 ? 'var(--danger)' : 'var(--success)'}">${Math.round(s.similarity * 100)}%</b>
            ${s.flagged ? ' · ' + badge('flagged', 'danger') : ' · ' + badge('original', 'success')}
            ${s.feedback ? ` · 💬 ${esc(s.feedback)}` : ''}</div>
          </div>
        </div>`).join('')}</div>` : ''}
    </div></div></div>`;

  document.querySelectorAll('.tabs .tab').forEach(t => {
    t.onclick = () => {
      document.querySelectorAll('.tabs .tab').forEach(x => x.classList.toggle('active', x === t));
      document.querySelectorAll('.tab-panel').forEach(p => { p.hidden = p.dataset.panel !== t.dataset.tab; });
    };
  });

  document.getElementById('subForm').onsubmit = async e => {
    e.preventDefault();
    const f = new FormData(e.target);
    try {
      const { submission } = await API.post(`/api/courses/${id}/assignments`, { title: f.get('title'), text: f.get('text') });
      if (submission.flagged) toast(`⚠ Submitted, but flagged: ${Math.round(submission.similarity * 100)}% similarity with another submission`, 'error');
      else toast('Assignment submitted ✓ (original work detected)', 'success');
      viewCourse(id);
    } catch (err) { toast(err.message, 'error'); }
  };
}

/* ---------- Quiz attempt (timed, anti back-navigation) ---------- */
let quizSession = null;

async function startQuiz(quizId) {
  const data = await API.get(`/api/quizzes/${quizId}/start`);
  const attempt = await API.post(`/api/quizzes/${quizId}/attempts`);
  quizSession = {
    quiz: data.quiz, questions: data.questions, attemptId: attempt.attempt._id,
    idx: 0, answers: {}, startTime: Date.now(), timerId: null,
  };
  renderQuizOverlay();
  history.pushState({ quiz: true }, '');
  window.addEventListener('popstate', quizPopStateGuard);
}

function quizPopStateGuard() {
  if (quizSession) {
    history.pushState({ quiz: true }, '');
    toast('Navigation is disabled during an active quiz attempt', 'error');
  } else {
    window.removeEventListener('popstate', quizPopStateGuard);
  }
}

function renderQuizOverlay() {
  const s = quizSession;
  if (!s) return;
  const q = s.questions[s.idx];
  const total = s.questions.length;
  const remaining = Math.max(0, s.quiz.timeLimit * 60 - Math.floor((Date.now() - s.startTime) / 1000));
  const mm = String(Math.floor(remaining / 60)).padStart(2, '0');
  const ss = String(remaining % 60).padStart(2, '0');

  document.getElementById('app').innerHTML = `
  <div class="quiz-overlay">
    <div class="quiz-topbar">
      <div class="qtitle">${icon('timer', 16)} ${esc(s.quiz.title)}</div>
      <div class="timer ${remaining <= 60 ? 'low' : ''}" id="qTimer">${icon('clock', 15)} ${mm}:${ss}</div>
      <button class="btn btn-danger btn-sm" id="quitQuiz">Exit quiz</button>
    </div>
    <div class="quiz-body">
      <div class="quiz-card-inner">
        <div class="q-num">Question ${s.idx + 1} of ${total} · ${q.marks} mark${q.marks !== 1 ? 's' : ''}</div>
        <h3>${esc(q.text)}</h3>
        ${q.type === 'short'
          ? `<input class="short-input" id="shortAnswer" placeholder="Type your answer…" value="${esc(s.answers[q._id] || '')}"/>`
          : (q.options || []).map((opt, oi) => `
            <div class="option ${String(s.answers[q._id]) === String(oi) ? 'selected' : ''}" data-opt="${oi}">
              <div class="radio"></div><span>${esc(opt)}</span>
            </div>`).join('')}
        <div class="quiz-footer">
          <div class="q-dots">${s.questions.map((_, i) => `<div class="q-dot ${i === s.idx ? 'now' : (i < s.idx || s.answers[s.questions[i]._id] != null) ? 'done' : ''}"></div>`).join('')}</div>
          <div class="flex">
            ${s.idx > 0 ? `<button class="btn btn-secondary" id="qPrev">${icon('arrow-left', 15)} Previous</button>` : ''}
            ${s.idx < total - 1 ? `<button class="btn btn-primary" id="qNext">Next ${icon('chevron-right', 15)}</button>`
              : `<button class="btn btn-primary" id="qSubmit">${icon('check-circle', 15)} Submit quiz</button>`}
          </div>
        </div>
      </div>
    </div>
  </div>`;

  document.querySelectorAll('.option').forEach(el => {
    el.onclick = () => { s.answers[q._id] = Number(el.dataset.opt); renderQuizOverlay(); };
  });
  const sa = document.getElementById('shortAnswer');
  if (sa) sa.oninput = () => { s.answers[q._id] = sa.value; };

  const prev = document.getElementById('qPrev');
  if (prev) prev.onclick = () => { s.idx--; renderQuizOverlay(); };
  const next = document.getElementById('qNext');
  if (next) next.onclick = () => { s.idx++; renderQuizOverlay(); };
  const sub = document.getElementById('qSubmit');
  if (sub) sub.onclick = () => submitQuiz();
  document.getElementById('quitQuiz').onclick = async () => {
    if (await confirmDialog({ title: 'Exit quiz?', text: 'If you exit without submitting, this attempt will be discarded. Are you sure?', confirmLabel: 'Exit quiz', danger: true })) {
      endQuizSession();
      location.hash = '#/student/quizzes';
    }
  };

  s.timerId = setInterval(() => {
    const left = Math.max(0, s.quiz.timeLimit * 60 - Math.floor((Date.now() - s.startTime) / 1000));
    const t = document.getElementById('qTimer');
    if (t) {
      t.innerHTML = `${icon('clock', 15)} ${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`;
      t.classList.toggle('low', left <= 60);
    }
    if (left <= 0) { toast("Time's up — auto-submitting…", 'error'); submitQuiz(); }
  }, 1000);
}

async function submitQuiz() {
  const s = quizSession;
  if (!s || s.submitting) return;
  const unanswered = s.questions.filter(q => s.answers[q._id] == null || s.answers[q._id] === '').length;
  if (unanswered > 0 && !(await confirmDialog({
    title: 'Submit quiz?',
    text: `You have ${unanswered} unanswered question(s). Do you want to submit anyway?`,
    confirmLabel: 'Submit quiz',
  }))) return;
  s.submitting = true;
  const timeTaken = Math.floor((Date.now() - s.startTime) / 1000);
  const answers = s.questions.map(q => ({ question: q._id, answer: s.answers[q._id] ?? null }));
  try {
    const { attempt } = await API.post(`/api/attempts/${s.attemptId}/submit`, { answers, timeTaken });
    endQuizSession();
    location.hash = `#/student/result/${attempt._id}`;
  } catch (err) {
    s.submitting = false;
    toast(err.message, 'error');
  }
}

function endQuizSession() {
  if (quizSession?.timerId) clearInterval(quizSession.timerId);
  quizSession = null;
  window.removeEventListener('popstate', quizPopStateGuard);
}

/* ---------- Result & feedback ---------- */
async function viewResult(attemptId) {
  shell(store.user?.role === 'student' ? 'student' : 'faculty',
    store.user?.role === 'student' ? '#/student/results' : '#/faculty',
    [{ label: 'Results', href: store.user?.role === 'student' ? '#/student/results' : undefined }, { label: 'Result' }]);
  const view = document.getElementById('view');
  view.innerHTML = `<div class="loading-page"><div><div class="spinner"></div></div></div>`;
  const { attempt } = await API.get(`/api/attempts/${attemptId}`);
  const qz = attempt.quiz;
  const score = attempt.effectiveScore ?? attempt.score;
  const pct = pctOf(score, attempt.maxScore);
  const timeTaken = `${Math.floor(attempt.timeTaken / 60)}m ${attempt.timeTaken % 60}s`;

  const review = (attempt.answers || []).map(a => {
    const q = (qz.questions || []).find(x => String(x._id) === String(a.question));
    if (!q) return '';
    const correctText = q.type === 'short'
      ? (q.acceptedAnswers || []).slice(0, 3).join(' / ')
      : (q.type === 'truefalse' ? (q.correctAnswer === 'T' ? 'True' : 'False') : (q.options || [])[q.correctAnswer]);
    const givenText = a.answer == null || a.answer === '' ? '<i>Not answered</i>' :
      q.type === 'mcq' ? esc((q.options || [])[a.answer] ?? '') :
      q.type === 'truefalse' ? (a.answer === 'T' ? 'True' : 'False') : esc(a.answer);
    return `<div class="review-item ${a.correct ? 'correct' : 'wrong'}">
      <div class="r-head">
        <span class="r-q">${esc(q.text)}</span>
        ${badge(a.correct ? '✓ Correct' : '✗ Wrong', a.correct ? 'success' : 'danger')}
        <span class="small text-3">${a.marksAwarded}/${q.marks} marks</span>
      </div>
      <div class="r-ans">Your answer: <b>${givenText}</b></div>
      ${!a.correct ? `<div class="r-ans">Correct answer: <b class="ok">${esc(correctText)}</b></div>` : ''}
    </div>`;
  }).join('');

  view.innerHTML = `
    <a class="btn btn-ghost btn-sm mb16" href="${store.user?.role === 'student' ? '#/student/results' : 'javascript:history.back()'}" style="padding-left:0">${icon('arrow-left', 15)} Back</a>
    <div class="card mb24"><div class="card-body">
      <div class="score-hero">
        ${scoreRing(pct)}
        <div style="flex:1;min-width:240px">
          <h1 style="font-size:21px">${esc(qz.title)}</h1>
          <div class="text-3 mt8">${esc(attempt.course?.title || '')} · Completed ${timeAgo(attempt.completedAt)} · Time taken: ${timeTaken}</div>
          <div class="mt16 flex flex-wrap">
            ${badge('Score: ' + score + '/' + attempt.maxScore, 'primary')}
            ${badge('Auto-graded', 'gray')}
            ${attempt.overrideScore != null ? badge('Manual override: ' + attempt.overrideScore + (attempt.overrideNote ? ' — ' + attempt.overrideNote : ''), 'warning') : ''}
          </div>
        </div>
      </div>
    </div></div>
    <h3 style="font-size:15px;font-weight:700;margin:8px 0 14px">Answer Review &amp; Feedback</h3>
    ${review || '<div class="card"><div class="empty">No answers recorded.</div></div>'}`;
}
