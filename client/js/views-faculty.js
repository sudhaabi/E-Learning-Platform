/* ============ Faculty views ============ */

async function fetchFacultyData() {
  const { courses } = await API.get('/api/courses');
  const enriched = [];
  for (const c of courses) {
    const { quizzes } = await API.get(`/api/courses/${c._id}/quizzes`);
    let attempts = [];
    for (const q of quizzes) {
      const { attempts: qa } = await API.get(`/api/quizzes/${q._id}/attempts`);
      attempts.push(...qa.map(a => ({ ...a, quizTitle: q.title })));
    }
    const detail = await API.get(`/api/courses/${c._id}`);
    enriched.push({ ...c, modules: detail.modules, quizzes, attempts });
  }
  return enriched;
}

function facultyCourseCardHtml(c) {
  const hours = Math.max(1, Math.round((c.modules?.length || 0) * 1.5));
  const attempts = c.attempts.filter(a => a.completedAt).length;
  return `<div class="course-card" onclick="location.hash='#/faculty/course/${c._id}'">
    <div class="cc-thumb" style="background:linear-gradient(130deg, ${c.color}, ${c.color}CC)">
      <span class="thumb-level">${c.quizzes.length} quizzes</span>
      <span class="thumb-ico">${icon('graduation-cap', 90)}</span>
      <span class="thumb-code">${esc(c.code)}</span>
    </div>
    <div class="cc-body">
      <div class="cc-partner">Department of Computer Science &amp; Engineering</div>
      <div class="cc-title">${esc(c.title)}</div>
      <div class="cc-instructor">${esc(c.faculty?.name || store.user?.name || '')}</div>
      <div class="cc-meta">
        <span class="flex">${icon('layers', 13)} ${c.modules?.length || 0} modules</span>
        <span class="flex">${icon('clock', 13)} ${hours}h</span>
        <span class="flex">${icon('users', 13)} ${attempts} attempts</span>
      </div>
    </div>
    <div class="cc-foot flex-between">
      <span class="badge badge-primary">${c.quizzes.length} quizzes</span>
      <span class="btn btn-primary btn-sm">Manage ${icon('chevron-right', 14)}</span>
    </div>
  </div>`;
}

/* ---------- Faculty Dashboard ---------- */
async function viewFacultyDashboard() {
  shell('faculty', '#/faculty', [{ label: 'Dashboard' }]);
  const view = document.getElementById('view');
  view.innerHTML = `<div class="loading-page"><div><div class="spinner"></div></div></div>`;
  const courses = await fetchFacultyData();
  const u = store.user;

  const allAttempts = courses.flatMap(c => c.attempts).filter(a => a.completedAt);
  const students = new Set(allAttempts.map(a => String(a.student?._id)));
  const avgPct = allAttempts.length
    ? Math.round(allAttempts.reduce((s, a) => s + pctOf(a.effectiveScore ?? a.score, a.maxScore), 0) / allAttempts.length)
    : 0;
  const totalQuizzes = courses.reduce((s, c) => s + c.quizzes.length, 0);

  const recent = allAttempts.slice().sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt)).slice(0, 6);

  view.innerHTML = `
    <div class="hero-banner">
      <div>
        <h1>Welcome back, ${esc(u.name.split(' ')[0])} 👋</h1>
        <div class="hero-sub">Here's what's happening in your courses today</div>
      </div>
      <div class="page-actions"><button class="btn btn-secondary" id="newCourseBtn">${icon('plus', 15)} New Course</button></div>
    </div>

    <div class="grid cols-4 mb24">
      ${statCard({ icon: 'book-open', tint: '#4F46E5', num: courses.length, label: 'Courses Managed' })}
      ${statCard({ icon: 'users', tint: '#059669', num: students.size, label: 'Students Reached' })}
      ${statCard({ icon: 'timer', tint: '#0284C7', num: totalQuizzes, label: 'Published Quizzes' })}
      ${statCard({ icon: 'percent', tint: '#D97706', num: avgPct + '%', label: 'Avg Student Score' })}
    </div>

    <div class="grid" style="grid-template-columns: 1.6fr 1fr" id="facDashCols">
      <div>
        <div class="flex-between mb16">
          <h3 style="font-size:15px;font-weight:700">My Courses</h3>
          <button class="btn btn-secondary btn-sm" id="newCourseBtn2">${icon('plus', 14)} Create Course</button>
        </div>
        ${courses.length ? `<div class="grid cols-2">${courses.map(c => facultyCourseCardHtml(c)).join('')}</div>`
        : emptyState({ icon: 'book-open', title: 'No courses yet', text: 'Create your first course to get started.', action: '<button class="btn btn-primary" onclick="document.getElementById(\'newCourseBtn\').click()">Create Course</button>' })}

        <h3 style="font-size:15px;font-weight:700;margin:26px 0 14px">Recent Quiz Activity</h3>
        ${recent.length ? `<div class="card table-wrap"><table class="table">
          <thead><tr><th>Student</th><th>Quiz</th><th>Completed</th><th>Score</th></tr></thead>
          <tbody>${recent.map(a => {
            const pct = pctOf(a.effectiveScore ?? a.score, a.maxScore);
            return `<tr>
              <td><div class="flex">${avatarHtml(a.student || { name: '?', color: '#94A3B8' }, 'sm')}<span class="cell-title">${esc(a.student?.name || '')}</span></div></td>
              <td>${esc(a.quizTitle || a.quiz?.title || '')}</td>
              <td class="text-3">${timeAgo(a.completedAt)}</td>
              <td>${badge(pct + '%', pct >= 70 ? 'success' : pct >= 40 ? 'warning' : 'danger')}</td>
            </tr>`;
          }).join('')}</tbody>
        </table></div>` : emptyState({ icon: 'history', title: 'No attempts yet', text: 'Student quiz attempts will appear here.' })}
      </div>

      <div>
        <div class="chart-box mb16">
          <h4>Quick Actions</h4>
          <div class="csub">Create and manage content</div>
          <div style="display:grid;gap:8px">
            <button class="btn btn-secondary" style="justify-content:flex-start" onclick="document.getElementById('newCourseBtn').click()">${icon('plus', 15)} Create Course</button>
            <button class="btn btn-secondary" style="justify-content:flex-start" onclick="location.hash='#/faculty/courses'">${icon('book-open', 15)} Manage Courses</button>
            <button class="btn btn-secondary" style="justify-content:flex-start" onclick="location.hash='#/faculty/quiz-management'">${icon('timer', 15)} Quiz Management</button>
            <button class="btn btn-secondary" style="justify-content:flex-start" onclick="location.hash='#/faculty/performance'">${icon('trending-up', 15)} Student Performance</button>
            <button class="btn btn-secondary" style="justify-content:flex-start" onclick="location.hash='#/faculty/reports'">${icon('bar-chart', 15)} Reports</button>
          </div>
        </div>
        <div class="chart-box">
          <h4>Performance by Course</h4>
          <div class="csub">Average student score</div>
          ${courses.length ? courses.map(c => {
            const atts = c.attempts.filter(a => a.completedAt);
            const avg = atts.length ? Math.round(atts.reduce((s, a) => s + pctOf(a.effectiveScore ?? a.score, a.maxScore), 0) / atts.length) : 0;
            return barRow(c.title, avg, avg >= 70 ? '#059669' : avg >= 40 ? '#D97706' : '#DC2626');
          }).join('') : '<div class="text-3 small">No attempts yet</div>'}
        </div>
      </div>
    </div>`;
  document.getElementById('newCourseBtn').onclick = () => courseModal();
  document.getElementById('newCourseBtn2').onclick = () => courseModal();
  const fc = document.getElementById('facDashCols');
  if (fc) { const check = () => fc.style.gridTemplateColumns = window.innerWidth < 980 ? '1fr' : '1.6fr 1fr'; check(); window.addEventListener('resize', check); }
}

function courseModal() {
  const m = modal(`
    <div class="modal-head"><h3>New Course</h3><button class="x" data-x>${icon('x', 18)}</button></div>
    <div class="modal-body">
      <form id="courseForm" novalidate>
        <div class="field"><label>Course title <span class="req">*</span></label><input class="input" name="title" required placeholder="Web Technology"/></div>
        <div class="field"><label>Course code <span class="req">*</span></label><input class="input" name="code" required placeholder="CS375"/></div>
        <div class="field"><label>Description</label><textarea class="textarea" name="description" rows="3" placeholder="What is this course about?" style="resize:vertical"></textarea></div>
        <div class="field-error" id="courseErr" hidden></div>
      </form>
    </div>
    <div class="modal-foot">
      <button class="btn btn-secondary" data-cancel>Cancel</button>
      <button class="btn btn-primary" data-save>${icon('check-circle', 15)} Create course</button>
    </div>`);
  m.querySelector('[data-x]').onclick = () => closeModal(m);
  m.querySelector('[data-cancel]').onclick = () => closeModal(m);
  m.querySelector('[data-save]').onclick = async () => {
    const f = new FormData(m.querySelector('#courseForm'));
    const errEl = m.querySelector('#courseErr');
    if (!f.get('title') || !f.get('code')) {
      errEl.textContent = 'Title and code are required'; errEl.hidden = false; return;
    }
    try {
      await API.post('/api/courses', { title: f.get('title'), code: f.get('code'), description: f.get('description') });
      closeModal(m); toast('Course created ✓', 'success');
      viewFacultyDashboard();
    } catch (err) { toast(err.message, 'error'); }
  };
}

/* ---------- My Courses list ---------- */
async function viewFacultyCourses(query = '') {
  shell('faculty', '#/faculty/courses', [{ label: 'My Courses' }]);
  const view = document.getElementById('view');
  view.innerHTML = `<div class="loading-page"><div><div class="spinner"></div></div></div>`;
  const courses = await fetchFacultyData();
  const q = (query || '').trim().toLowerCase();
  const filtered = q
    ? courses.filter(c => (c.title + ' ' + c.code + ' ' + (c.faculty?.name || '')).toLowerCase().includes(q))
    : courses;
  view.innerHTML = `
    <div class="page-head">
      <div><h1>My Courses</h1><div class="page-sub">Manage content, quizzes and analytics</div></div>
      <div class="page-actions"><button class="btn btn-primary" id="newCourseBtn">${icon('plus', 15)} New Course</button></div>
    </div>
    ${q ? `<div class="toolbar"><div class="search-box" style="max-width:none;flex:1"><span class="search-ico">${icon('search', 16)}</span><input class="input" id="courseSearch" placeholder="Search courses…" value="${esc(query)}"/></div></div>` : ''}
    ${filtered.length ? `<div class="grid cols-3">${filtered.map(c => facultyCourseCardHtml(c)).join('')}</div>`
    : emptyState({ icon: q ? 'search' : 'book-open', title: q ? 'No matching courses' : 'No courses yet', text: q ? `Nothing matches "${esc(query)}". Try a different search.` : 'Create your first course to get started.' })}`;
  document.getElementById('newCourseBtn').onclick = () => courseModal();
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

/* ---------- Course Management (detail) ---------- */
async function viewFacultyCourse(id) {
  shell('faculty', '#/faculty/courses', [{ label: 'My Courses', href: '#/faculty/courses' }, { label: 'Course Management' }]);
  const view = document.getElementById('view');
  view.innerHTML = `<div class="loading-page"><div><div class="spinner"></div></div></div>`;

  const [{ course, modules, quizzes }, analytics, { submissions }] = await Promise.all([
    API.get(`/api/courses/${id}`),
    API.get(`/api/analytics/course/${id}`),
    API.get(`/api/courses/${id}/assignments`),
  ]);
  const icons = { video: ['video', 'ci-video'], pdf: ['file-text', 'ci-pdf'], notes: ['file', 'ci-notes'], link: ['link', 'ci-link'] };
  const quizStats = {};
  analytics.quizStats.forEach(qs => quizStats[qs.quizId] = qs);

  view.innerHTML = `
    <a class="btn btn-ghost btn-sm mb16" href="#/faculty/courses" style="padding-left:0">${icon('arrow-left', 15)} Back</a>
    <div class="course-hero">
      <div class="ch-code">${esc(course.code)}</div>
      <h1>${esc(course.title)}</h1>
      <div class="ch-desc">${esc(course.description || '')}</div>
      <div class="ch-meta">
        <span class="flex">${icon('layers', 15)} ${modules.length} modules</span>
        <span class="flex">${icon('timer', 15)} ${quizzes.length} quizzes</span>
        <span class="flex">${icon('history', 15)} ${analytics.totals.attempts} attempts</span>
      </div>
      <div style="margin-top:18px;display:flex;gap:10px;flex-wrap:wrap">
        <button class="btn btn-secondary" id="addModuleBtn">${icon('plus', 15)} Module</button>
        <button class="btn btn-primary" id="newQuizBtn" style="background:#fff;color:var(--primary-dark)">${icon('plus', 15)} Create Quiz</button>
      </div>
    </div>

    <div class="grid cols-4 mb24">
      ${statCard({ icon: 'layers', tint: '#0056D2', num: modules.length, label: 'Modules' })}
      ${statCard({ icon: 'timer', tint: '#0284C7', num: quizzes.length, label: 'Quizzes' })}
      ${statCard({ icon: 'history', tint: '#059669', num: analytics.totals.attempts, label: 'Attempts' })}
      ${statCard({ icon: 'flag', tint: '#DC2626', num: analytics.flaggedSubmissions.length, label: 'Plagiarism Flags' })}
    </div>

    <div class="grid" style="grid-template-columns: 1.5fr 1fr" id="courseCols">
      <div>
        <h3 style="font-size:15px;font-weight:700;margin:8px 0 14px">Modules &amp; Materials</h3>
        ${modules.length ? modules.map((m, i) => `
          <div class="module-item open">
            <div class="module-head" onclick="this.parentElement.classList.toggle('open')">
              <div class="m-num">${i + 1}</div>
              <h4>${esc(m.title)}</h4>
              <div class="m-meta">${m.content.length} items</div>
              <span class="m-chevron">${icon('chevron-down', 18)}</span>
            </div>
            <div class="module-body">
              ${m.content.map(ci => { const [ic, cls] = icons[ci.type] || icons.notes; return `
                <div class="content-item">
                  <div class="ci-icon ${cls}">${icon(ic, 17)}</div>
                  <div><div class="ci-title">${esc(ci.title)}</div>${ci.duration ? `<div class="ci-dur">${esc(ci.duration)}</div>` : ''}</div>
                  ${ci.url && ci.url !== '#' ? `<a class="btn btn-secondary btn-sm ci-open" href="${esc(ci.url)}" target="_blank" rel="noopener">Open ${icon('external-link', 13)}</a>` : ''}
                </div>`; }).join('') || '<div class="text-3 small">No content yet</div>'}
              <button class="btn btn-secondary btn-sm mt16" data-upload="${m._id}">${icon('upload', 14)} Add content</button>
            </div>
          </div>`).join('')
        : emptyState({ icon: 'layers', title: 'No modules', text: 'Create modules to organize your course content.' })}

        <h3 style="font-size:15px;font-weight:700;margin:28px 0 14px">Quiz Management</h3>
        ${quizzes.length ? quizzes.map(q => {
          const qs = quizStats[q._id];
          return `<div class="quiz-card mb16">
            <div class="qc-top">
              <div><div class="qc-title">${esc(q.title)}</div><div class="qc-desc">${esc(q.description || '')}</div></div>
              ${badge(q.questions.length + ' questions · ' + q.timeLimit + ' min · ' + (q.randomize ? '🔀 randomized' : 'fixed'), 'gray')}
            </div>
            <div class="quiz-meta">
              <span class="flex">${icon('history', 14)} <b>${qs?.attempts || 0}</b> attempts</span>
              <span class="flex">${icon('percent', 14)} avg score <b>${qs?.avgScore || 0}</b></span>
              <span class="flex">${icon('target', 14)} <b>${qs?.maxScore || 0}</b> marks</span>
            </div>
            <div class="flex">
              <button class="btn btn-secondary btn-sm" onclick="location.hash='#/faculty/quiz/${q._id}'">Review attempts ${icon('chevron-right', 14)}</button>
              <button class="btn btn-secondary btn-sm" onclick="quizBuilderModal('${id}')">${icon('plus', 14)} Add another quiz</button>
            </div>
          </div>`;
        }).join('') : emptyState({ icon: 'timer', title: 'No quizzes', text: 'Create your first quiz for this course.' })}

        <h3 style="font-size:15px;font-weight:700;margin:28px 0 14px">Assignment Submissions</h3>
        <div class="card table-wrap"><table class="table">
          <thead><tr><th>Student</th><th>Title</th><th>Similarity</th><th>Status</th><th>Feedback</th><th></th></tr></thead>
          <tbody>${submissions.length ? submissions.map(s => `
            <tr>
              <td><div class="flex">${avatarHtml(s.student || { name: '?' }, 'sm')}<span class="cell-title">${esc(s.student?.name || '')}</span></div></td>
              <td><div class="cell-title">${esc(s.title)}</div><div class="cell-sub">${timeAgo(s.createdAt)}</div></td>
              <td><b style="color:${s.similarity >= 0.5 ? 'var(--danger)' : 'var(--success)'}">${Math.round(s.similarity * 100)}%</b></td>
              <td>${s.flagged ? badge('flagged', 'danger', true) : badge('original', 'success', true)}</td>
              <td class="small text-3">${esc(s.feedback || '—')}</td>
              <td><div class="row-actions"><button class="btn btn-secondary btn-sm" data-sub="${s._id}">Review</button></div></td>
            </tr>`).join('') : '<tr><td colspan="6" class="text-3">No submissions yet</td></tr>'}</tbody>
        </table></div>
      </div>

      <div>
        <h3 style="font-size:15px;font-weight:700;margin:8px 0 14px">Student Performance</h3>
        <div class="chart-box mb16">
          <h4>Quiz Performance Trend</h4>
          <div class="csub">Average score % per attempt</div>
          ${analytics.quizStats.length ? analytics.quizStats.map(qs => `
            <div style="margin-bottom:18px">
              <div class="small" style="font-weight:600;margin-bottom:8px">${esc(qs.title)} <span class="text-3">(${qs.attempts} attempts · avg ${qs.avgScore}/${qs.maxScore})</span></div>
              ${qs.trend.length > 1 ? lineChart(qs.trend.map(t => ({ label: '#' + t.n, y: t.pct }))) : '<div class="text-3 small">Not enough attempts yet</div>'}
            </div>`).join('') : '<div class="text-3 small">No attempts yet</div>'}
        </div>
        <div class="chart-box mb16">
          <h4>Content Engagement</h4>
          <div class="csub">Module completion rate</div>
          ${analytics.engagement.length ? analytics.engagement.map(e => barRow(e.title, e.percent, '#4F46E5')).join('') : '<div class="text-3 small">No data</div>'}
        </div>
        <div class="chart-box mb16">
          <h4>⚠️ At-Risk Students</h4>
          <div class="csub">Avg score &lt; 50% or progress &lt; 40%</div>
          ${analytics.atRisk.length ? analytics.atRisk.map(s => `
            <div class="list-row">
              ${avatarHtml({ name: s.name, color: '#DC2626' }, 'sm')}
              <div class="lr-info"><div class="lr-name">${esc(s.name)}</div>
                <div class="lr-meta">${s.avgScorePct != null ? 'avg score ' + s.avgScorePct + '%' : 'no attempts'} · progress ${s.progressPct}%</div></div>
            </div>`).join('') : badge('✓ No at-risk students', 'success')}
        </div>
        <div class="chart-box">
          <h4>🔍 Plagiarism Flags</h4>
          <div class="csub">High-similarity submissions</div>
          ${analytics.flaggedSubmissions.length ? analytics.flaggedSubmissions.map(f => `
            <div class="list-row">
              <div class="lr-info"><div class="lr-name">${esc(f.title)}</div>
                <div class="lr-meta">${esc(f.student)} · <b style="color:var(--danger)">${f.similarity}% similar</b></div></div>
            </div>`).join('') : badge('✓ No flags', 'success')}
        </div>
      </div>
    </div>`;

  document.getElementById('addModuleBtn').onclick = async () => {
    const title = prompt('Module title:');
    if (!title) return;
    await API.post(`/api/courses/${id}/modules`, { title });
    toast('Module added ✓', 'success');
    viewFacultyCourse(id);
  };
  document.getElementById('newQuizBtn').onclick = () => quizBuilderModal(id);
  view.querySelectorAll('[data-upload]').forEach(b => b.onclick = () => contentModal(id, b.dataset.upload));
  view.querySelectorAll('[data-sub]').forEach(b => b.onclick = () => submissionModal(b.dataset.sub, id));
  const cc = document.getElementById('courseCols');
  if (cc) { const check = () => cc.style.gridTemplateColumns = window.innerWidth < 980 ? '1fr' : '1.5fr 1fr'; check(); window.addEventListener('resize', check); }
}

function contentModal(courseId, moduleId) {
  const m = modal(`
    <div class="modal-head"><h3>Add Content</h3><button class="x" data-x>${icon('x', 18)}</button></div>
    <div class="modal-body">
      <form id="contentForm" enctype="multipart/form-data">
        <div class="field"><label>Type</label>
          <select class="select" name="type">
            <option value="notes">📝 Notes</option><option value="video">▶️ Video</option>
            <option value="pdf">📄 PDF</option><option value="link">🔗 Link</option>
          </select></div>
        <div class="field"><label>Title <span class="req">*</span></label><input class="input" name="title" required placeholder="Lecture 1 – Intro"/></div>
        <div class="field"><label>Duration</label><input class="input" name="duration" placeholder="12:30 or 20 min"/></div>
        <div class="field"><label>File (video / PDF / notes)</label><input class="input" type="file" name="file"/></div>
        <div class="field"><label>…or external URL</label><input class="input" name="url" placeholder="https://…"/></div>
        <div class="form-hint">Max file size: 100 MB</div>
      </form>
    </div>
    <div class="modal-foot">
      <button class="btn btn-secondary" data-cancel>Cancel</button>
      <button class="btn btn-primary" data-save>${icon('upload', 15)} Add content</button>
    </div>`);
  m.querySelector('[data-x]').onclick = () => closeModal(m);
  m.querySelector('[data-cancel]').onclick = () => closeModal(m);
  m.querySelector('[data-save]').onclick = async () => {
    const fd = new FormData(m.querySelector('#contentForm'));
    try {
      await API.post(`/api/courses/modules/${moduleId}/content`, fd, true);
      closeModal(m); toast('Content added ✓', 'success');
      viewFacultyCourse(courseId);
    } catch (err) { toast(err.message, 'error'); }
  };
}

function quizBuilderModal(courseId) {
  const blank = () => ({ type: 'mcq', text: '', options: ['', '', '', ''], correct: 0, accepted: '', marks: 1 });
  let questions = [blank()];

  const m = modal(`
    <div class="modal-head"><h3>Create Quiz</h3><button class="x" data-x>${icon('x', 18)}</button></div>
    <div class="modal-body">
      <form id="quizForm">
        <div class="field"><label>Quiz title <span class="req">*</span></label><input class="input" name="title" required placeholder="Quiz 1 – Basics"/></div>
        <div class="field"><label>Description</label><input class="input" name="description" placeholder="Optional"/></div>
        <div class="form-row">
          <div class="field"><label>Time limit (minutes) <span class="req">*</span></label><input class="input" type="number" name="timeLimit" min="1" value="10"/></div>
          <div class="field"><label>Passing score (%)</label><input class="input" type="number" name="passing" min="0" max="100" value="40"/><div class="form-hint">Reference only — not enforced by backend</div></div>
        </div>
        <label class="checkbox-row" style="margin-bottom:16px"><input type="checkbox" name="randomize" checked/> Shuffle questions &amp; options per attempt</label>
        <div id="qList"></div>
        <button type="button" class="btn btn-secondary btn-block" id="addQ">${icon('plus', 15)} Add question</button>
      </form>
    </div>
    <div class="modal-foot">
      <button class="btn btn-secondary" data-cancel>Cancel</button>
      <button class="btn btn-primary" data-save>${icon('check-circle', 15)} Publish quiz</button>
    </div>`, true);

  const list = m.querySelector('#qList');
  function renderQuestions() {
    list.innerHTML = questions.map((q, qi) => `
      <div class="q-builder" data-qi="${qi}">
        <div class="flex-between" style="margin-bottom:10px">
          <b class="small">Question ${qi + 1}</b>
          <button type="button" class="btn-icon" data-del="${qi}" title="Delete question">${icon('trash', 16)}</button>
        </div>
        <div class="q-head">
          <select name="qtype" data-f="type">
            <option value="mcq" ${q.type === 'mcq' ? 'selected' : ''}>Multiple choice</option>
            <option value="truefalse" ${q.type === 'truefalse' ? 'selected' : ''}>True / False</option>
            <option value="short" ${q.type === 'short' ? 'selected' : ''}>Short answer (auto-graded)</option>
          </select>
          <input type="number" name="marks" data-f="marks" min="1" value="${q.marks}" style="width:90px" class="input" title="Marks" placeholder="Marks"/>
        </div>
        <div class="field"><input class="input" type="text" name="qtext" data-f="text" required placeholder="Question text…" value="${esc(q.text)}"/></div>
        <div class="opts" data-opts></div>
        <div class="short-wrap" ${q.type === 'short' ? '' : 'style="display:none"'}>
          <div class="field"><label>Accepted answers (comma separated)</label>
            <input class="input" type="text" name="accepted" data-f="accepted" value="${esc(q.accepted)}" placeholder="const, CONST"/></div>
        </div>
      </div>`).join('');

    list.querySelectorAll('.q-builder').forEach(el => {
      const qi = Number(el.dataset.qi);
      const q = questions[qi];
      el.querySelector('[data-f=type]').onchange = e => { q.type = e.target.value; renderQuestions(); };
      el.querySelector('[data-f=text]').oninput = e => { q.text = e.target.value; };
      el.querySelector('[data-f=marks]').oninput = e => { q.marks = Number(e.target.value); };
      el.querySelector('[data-f=accepted]').oninput = e => { q.accepted = e.target.value; };
      el.querySelector('[data-del]').onclick = () => { questions.splice(qi, 1); renderQuestions(); };
      renderOpts(el, q);
    });
  }

  function renderOpts(el, q) {
    const wrap = el.querySelector('[data-opts]');
    if (q.type === 'short') { wrap.style.display = 'none'; el.querySelector('.short-wrap').style.display = ''; return; }
    el.querySelector('.short-wrap').style.display = 'none';
    wrap.style.display = '';
    let opts = q.options.length ? q.options : ['', ''];
    if (q.type === 'truefalse') opts = ['True', 'False'];
    wrap.innerHTML = opts.map((o, oi) => `
      <div class="opt-row">
        <input type="radio" name="correct${el.dataset.qi}" data-oi="${oi}" ${String(q.correct) === String(oi) || (q.correct == null && oi === 0) ? 'checked' : ''} title="Correct answer"/>
        <input class="input" type="text" value="${esc(o)}" data-oi="${oi}" ${q.type === 'truefalse' ? 'disabled' : ''} placeholder="Option ${oi + 1}"/>
        <span class="opt-correct">correct</span>
      </div>`).join('');
    wrap.querySelectorAll('input[type=radio]').forEach(r => r.onchange = () => { q.correct = Number(r.dataset.oi); });
    wrap.querySelectorAll('input[type=text]').forEach(inp => inp.oninput = () => { q.options[Number(inp.dataset.oi)] = inp.value; });
  }

  renderQuestions();
  m.querySelector('[data-x]').onclick = () => closeModal(m);
  m.querySelector('[data-cancel]').onclick = () => closeModal(m);
  m.querySelector('#addQ').onclick = () => { questions.push(blank()); renderQuestions(); };

  m.querySelector('[data-save]').onclick = async () => {
    const f = new FormData(m.querySelector('#quizForm'));
    const clean = questions.map(q => ({
      type: q.type, text: q.text,
      options: q.type === 'short' ? [] : (q.type === 'truefalse' ? ['T', 'F'] : q.options.filter(o => o.trim() !== '')),
      correctAnswer: q.type === 'truefalse' ? (String(q.correct) === '1' ? 'F' : 'T') : q.correct,
      acceptedAnswers: q.type === 'short' ? (q.accepted || '').split(',').map(s => s.trim()).filter(Boolean) : [],
      marks: Number(q.marks) || 1,
    }));
    if (clean.some(q => !q.text)) { toast('Every question needs text', 'error'); return; }
    if (clean.some(q => q.type !== 'short' && (!q.options || q.options.length < 2))) { toast('MCQ/TF questions need options', 'error'); return; }
    try {
      await API.post(`/api/courses/${courseId}/quizzes`, {
        title: f.get('title'), description: f.get('description'),
        timeLimit: f.get('timeLimit'), randomize: f.get('randomize') === 'on',
        questions: clean,
      });
      closeModal(m); toast('Quiz published ✓', 'success');
      viewFacultyCourse(courseId);
    } catch (err) { toast(err.message, 'error'); }
  };
}

function submissionModal(subId, courseId) {
  API.get(`/api/courses/${courseId}/assignments`).then(({ submissions }) => {
    const s = submissions.find(x => String(x._id) === String(subId));
    if (!s) return;
    const m = modal(`
      <div class="modal-head"><h3>${esc(s.title)}</h3><button class="x" data-x>${icon('x', 18)}</button></div>
      <div class="modal-body">
        <div class="flex flex-wrap mb16">
          ${badge(s.student?.name || '', 'primary')}
          ${badge(Math.round(s.similarity * 100) + '% similarity', s.similarity >= 0.5 ? 'danger' : 'success')}
          ${s.flagged ? badge('flagged', 'danger') : badge('original', 'success')}
        </div>
        <div class="field"><label>Submission text</label>
          <textarea class="textarea" rows="8" readonly style="resize:vertical">${esc(s.text)}</textarea></div>
        <form id="fbForm">
          <div class="field"><label>Feedback</label><input class="input" name="feedback" value="${esc(s.feedback || '')}" placeholder="Add feedback for the student…"/></div>
          <label class="checkbox-row"><input type="checkbox" name="flagged" ${s.flagged ? 'checked' : ''}/> Keep plagiarism flag</label>
        </form>
      </div>
      <div class="modal-foot">
        <button class="btn btn-secondary" data-cancel>Close</button>
        <button class="btn btn-primary" data-save>${icon('check-circle', 15)} Save feedback</button>
      </div>`);
    m.querySelector('[data-x]').onclick = () => closeModal(m);
    m.querySelector('[data-cancel]').onclick = () => closeModal(m);
    m.querySelector('[data-save]').onclick = async () => {
      const f = new FormData(m.querySelector('#fbForm'));
      await API.patch(`/api/courses/submissions/${s._id}/feedback`, { feedback: f.get('feedback'), flagged: f.get('flagged') === 'on' });
      closeModal(m); toast('Feedback saved ✓', 'success');
      viewFacultyCourse(courseId);
    };
  });
}

/* ---------- Quiz Management (all quizzes) ---------- */
async function viewFacultyQuizManagement() {
  shell('faculty', '#/faculty/quiz-management', [{ label: 'Quiz Management' }]);
  const view = document.getElementById('view');
  view.innerHTML = `<div class="loading-page"><div><div class="spinner"></div></div></div>`;
  const courses = await fetchFacultyData();
  const all = courses.flatMap(c => c.quizzes.map(q => {
    const atts = c.attempts.filter(a => String(a.quiz?._id) === String(q._id) && a.completedAt);
    const avg = atts.length ? Math.round(atts.reduce((s, a) => s + pctOf(a.effectiveScore ?? a.score, a.maxScore), 0) / atts.length) : null;
    return { ...q, course: c, attempts: atts.length, avg };
  }));
  view.innerHTML = `
    <div class="page-head">
      <div><h1>Quiz Management</h1><div class="page-sub">Create, configure and review quizzes</div></div>
    </div>
    ${all.length ? `<div class="card table-wrap"><table class="table">
      <thead><tr><th>Quiz</th><th>Course</th><th>Questions</th><th>Time</th><th>Attempts</th><th>Avg Score</th><th></th></tr></thead>
      <tbody>${all.map(q => `
        <tr>
          <td><div class="cell-title">${esc(q.title)}</div><div class="cell-sub">${esc(q.description || '')}</div></td>
          <td>${esc(q.course.title)}<div class="cell-sub">${esc(q.course.code)}</div></td>
          <td>${q.questions.length}</td>
          <td>${q.timeLimit} min</td>
          <td>${q.attempts}</td>
          <td>${q.avg != null ? badge(q.avg + '%', q.avg >= 70 ? 'success' : q.avg >= 40 ? 'warning' : 'danger') : '<span class="text-3">—</span>'}</td>
          <td><div class="row-actions"><button class="btn btn-secondary btn-sm" onclick="location.hash='#/faculty/quiz/${q._id}'">Review</button></div></td>
        </tr>`).join('')}</tbody>
    </table></div>` : emptyState({ icon: 'timer', title: 'No quizzes', text: 'Create a quiz from any course page.' })}`;
}

/* ---------- Student Performance ---------- */
async function viewFacultyPerformance() {
  shell('faculty', '#/faculty/performance', [{ label: 'Student Performance' }]);
  const view = document.getElementById('view');
  view.innerHTML = `<div class="loading-page"><div><div class="spinner"></div></div></div>`;
  const courses = await fetchFacultyData();
  const allAttempts = courses.flatMap(c => c.attempts).filter(a => a.completedAt);
  const avgPct = allAttempts.length ? Math.round(allAttempts.reduce((s, a) => s + pctOf(a.effectiveScore ?? a.score, a.maxScore), 0) / allAttempts.length) : 0;
  const trend = allAttempts.slice().sort((a, b) => new Date(a.completedAt) - new Date(b.completedAt))
    .map((a, i) => ({ label: '#' + (i + 1), y: pctOf(a.effectiveScore ?? a.score, a.maxScore) }));

  // per-student averages
  const byStudent = {};
  allAttempts.forEach(a => {
    const k = String(a.student?._id);
    byStudent[k] = byStudent[k] || { name: a.student?.name || '?', scores: [] };
    byStudent[k].scores.push(pctOf(a.effectiveScore ?? a.score, a.maxScore));
  });
  const studentRows = Object.values(byStudent).map(s => ({ name: s.name, avg: Math.round(s.scores.reduce((x, y) => x + y, 0) / s.scores.length), count: s.scores.length }))
    .sort((a, b) => a.avg - b.avg);

  view.innerHTML = `
    <div class="page-head">
      <div><h1>Student Performance</h1><div class="page-sub">Quiz results, engagement and at-risk students</div></div>
    </div>
    <div class="grid cols-4 mb24">
      ${statCard({ icon: 'history', tint: '#4F46E5', num: allAttempts.length, label: 'Total Attempts' })}
      ${statCard({ icon: 'percent', tint: '#059669', num: avgPct + '%', label: 'Average Score' })}
      ${statCard({ icon: 'users', tint: '#0284C7', num: Object.keys(byStudent).length, label: 'Active Students' })}
      ${statCard({ icon: 'alert-triangle', tint: '#DC2626', num: studentRows.filter(s => s.avg < 50).length, label: 'At-Risk Students' })}
    </div>
    <div class="grid" style="grid-template-columns: 1.4fr 1fr" id="perfCols">
      <div class="chart-box">
        <h4>Performance Trend</h4>
        <div class="csub">Score % per attempt (chronological)</div>
        ${lineChart(trend)}
      </div>
      <div class="chart-box">
        <h4>Student Averages</h4>
        <div class="csub">Lowest first — identify students who need help</div>
        ${studentRows.length ? studentRows.map(s => barRow(s.name, s.avg, s.avg >= 70 ? '#059669' : s.avg >= 50 ? '#D97706' : '#DC2626')).join('') : '<div class="text-3 small">No attempts yet</div>'}
      </div>
    </div>
    <h3 style="font-size:15px;font-weight:700;margin:28px 0 14px">All Attempts</h3>
    <div class="card table-wrap"><table class="table">
      <thead><tr><th>Student</th><th>Quiz</th><th>Course</th><th>Completed</th><th>Score</th></tr></thead>
      <tbody>${allAttempts.slice().sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt)).map(a => {
        const pct = pctOf(a.effectiveScore ?? a.score, a.maxScore);
        return `<tr>
          <td><div class="flex">${avatarHtml(a.student || { name: '?' }, 'sm')}<span class="cell-title">${esc(a.student?.name || '')}</span></div></td>
          <td>${esc(a.quiz?.title || a.quizTitle || '')}</td>
          <td>${esc(a.course?.title || '')}</td>
          <td class="text-3">${timeAgo(a.completedAt)}</td>
          <td>${badge(pct + '%', pct >= 70 ? 'success' : pct >= 40 ? 'warning' : 'danger')}</td>
        </tr>`;
      }).join('')}</tbody>
    </table></div>`;
  const pc = document.getElementById('perfCols');
  if (pc) { const check = () => pc.style.gridTemplateColumns = window.innerWidth < 980 ? '1fr' : '1.4fr 1fr'; check(); window.addEventListener('resize', check); }
}

/* ---------- Reports ---------- */
async function viewFacultyReports() {
  shell('faculty', '#/faculty/reports', [{ label: 'Reports' }]);
  const view = document.getElementById('view');
  view.innerHTML = `<div class="loading-page"><div><div class="spinner"></div></div></div>`;
  const courses = await fetchFacultyData();
  const allAttempts = courses.flatMap(c => c.attempts).filter(a => a.completedAt);
  const submissions = [];
  for (const c of courses) {
    const { submissions: subs } = await API.get(`/api/courses/${c._id}/assignments`);
    submissions.push(...subs.map(s => ({ ...s, course: c })));
  }
  const flagged = submissions.filter(s => s.flagged);

  view.innerHTML = `
    <div class="page-head">
      <div><h1>Reports</h1><div class="page-sub">Export real data as CSV reports</div></div>
      <div class="page-actions">
        <button class="btn btn-secondary" id="expAttempts">${icon('download', 15)} Quiz Attempts CSV</button>
        <button class="btn btn-secondary" id="expSubs">${icon('download', 15)} Submissions CSV</button>
      </div>
    </div>
    <div class="grid cols-3 mb24">
      ${statCard({ icon: 'history', tint: '#4F46E5', num: allAttempts.length, label: 'Quiz Attempts' })}
      ${statCard({ icon: 'send', tint: '#0284C7', num: submissions.length, label: 'Assignment Submissions' })}
      ${statCard({ icon: 'flag', tint: '#DC2626', num: flagged.length, label: 'Plagiarism Flags' })}
    </div>
    <h3 style="font-size:15px;font-weight:700;margin:8px 0 14px">Plagiarism Report</h3>
    ${submissions.length ? `<div class="card table-wrap"><table class="table">
      <thead><tr><th>Student</th><th>Course</th><th>Title</th><th>Similarity</th><th>Status</th><th>Submitted</th></tr></thead>
      <tbody>${submissions.map(s => `
        <tr>
          <td><div class="flex">${avatarHtml(s.student || { name: '?' }, 'sm')}<span class="cell-title">${esc(s.student?.name || '')}</span></div></td>
          <td>${esc(s.course?.title || '')}</td>
          <td class="cell-title">${esc(s.title)}</td>
          <td><b style="color:${s.similarity >= 0.5 ? 'var(--danger)' : 'var(--success)'}">${Math.round(s.similarity * 100)}%</b></td>
          <td>${s.flagged ? badge('flagged', 'danger', true) : badge('original', 'success', true)}</td>
          <td class="text-3">${timeAgo(s.createdAt)}</td>
        </tr>`).join('')}</tbody>
    </table></div>` : emptyState({ icon: 'send', title: 'No submissions', text: 'Assignment submissions will appear here.' })}`;

  document.getElementById('expAttempts').onclick = () => {
    downloadCSV('quiz-attempts.csv', [
      ['Student', 'Email', 'Quiz', 'Course', 'Score', 'Max Score', 'Percent', 'Time Taken (s)', 'Completed At'],
      ...allAttempts.map(a => [a.student?.name || '', a.student?.email || '', a.quiz?.title || '', a.course?.title || '', a.effectiveScore ?? a.score, a.maxScore, pctOf(a.effectiveScore ?? a.score, a.maxScore) + '%', a.timeTaken, a.completedAt]),
    ]);
  };
  document.getElementById('expSubs').onclick = () => {
    downloadCSV('submissions.csv', [
      ['Student', 'Email', 'Course', 'Title', 'Similarity %', 'Flagged', 'Submitted At'],
      ...submissions.map(s => [s.student?.name || '', s.student?.email || '', s.course?.title || '', s.title, Math.round(s.similarity * 100), s.flagged ? 'YES' : 'NO', s.createdAt]),
    ]);
  };
}

/* ---------- Faculty Profile ---------- */
function viewFacultyProfile() {
  shell('faculty', '#/faculty/profile', [{ label: 'Profile' }]);
  const view = document.getElementById('view');
  const u = store.user;
  view.innerHTML = `
    <div class="page-head"><div><h1>Profile</h1><div class="page-sub">Your account information</div></div></div>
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
