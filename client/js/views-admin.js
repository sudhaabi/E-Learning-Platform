/* ============ Admin views ============ */

/* ---------- Admin Dashboard ---------- */
async function viewAdminDashboard() {
  shell('admin', '#/admin', [{ label: 'Dashboard' }]);
  const view = document.getElementById('view');
  view.innerHTML = `<div class="loading-page"><div><div class="spinner"></div></div></div>`;
  const a = await API.get('/api/analytics/platform');
  const u = store.user;

  const roleCounts = [
    { label: 'Students', num: a.students, tint: '#0284C7', ic: 'user' },
    { label: 'Faculty', num: a.faculty, tint: '#D97706', ic: 'clipboard-list' },
    { label: 'Admins', num: a.users - a.students - a.faculty, tint: '#4F46E5', ic: 'shield' },
  ];

  view.innerHTML = `
    <div class="hero-banner">
      <div>
        <h1>Welcome back, ${esc(u.name.split(' ')[0])} 👋</h1>
        <div class="hero-sub">Platform-wide overview &amp; management</div>
      </div>
      <div class="hero-stats">
        <div class="hs"><div class="n">${a.users}</div><div class="l">Users</div></div>
        <div class="hs"><div class="n">${a.courses}</div><div class="l">Courses</div></div>
        <div class="hs"><div class="n">${a.quizzes}</div><div class="l">Quizzes</div></div>
        <div class="hs"><div class="n">${a.attempts}</div><div class="l">Attempts</div></div>
      </div>
    </div>

    <div class="grid cols-4 mb24">
      ${statCard({ icon: 'users', tint: '#0284C7', num: a.students, label: 'Students' })}
      ${statCard({ icon: 'clipboard-list', tint: '#D97706', num: a.faculty, label: 'Faculty' })}
      ${statCard({ icon: 'layers', tint: '#0056D2', num: a.modules, label: 'Modules' })}
      ${statCard({ icon: 'send', tint: '#059669', num: a.submissions, label: 'Assignments' })}
    </div>
    <div class="grid cols-4 mb24">
      ${statCard({ icon: 'flag', tint: '#DC2626', num: a.flagged, label: 'Plagiarism Flags' })}
      ${statCard({ icon: 'activity', tint: '#6C0F91', num: a.recent.length, label: 'Recent Activity' })}
      ${statCard({ icon: 'book-open', tint: '#059669', num: a.courses, label: 'Courses' })}
      ${statCard({ icon: 'timer', tint: '#0284C7', num: a.quizzes, label: 'Quizzes' })}
    </div>

    <div class="grid" style="grid-template-columns: 1fr 1fr" id="adminCols">
      <div class="chart-box">
        <h4>Users by Role</h4>
        <div class="csub">Platform user distribution</div>
        ${barRow('Students', a.users ? Math.round(a.students / a.users * 100) : 0, '#0284C7')}
        ${barRow('Faculty', a.users ? Math.round(a.faculty / a.users * 100) : 0, '#D97706')}
        ${barRow('Admins', a.users ? Math.round((a.users - a.students - a.faculty) / a.users * 100) : 0, '#6C0F91')}
      </div>
      <div class="chart-box">
        <h4>Recent Activity</h4>
        <div class="csub">Latest quiz attempts</div>
        ${a.recent.length ? a.recent.map(r => `
          <div class="list-row">
            ${avatarHtml(r.student || { name: '?' }, 'sm')}
            <div class="lr-info">
              <div class="lr-name">${esc(r.student?.name || '')} <span class="text-3" style="font-weight:400">completed</span> “${esc(r.quiz?.title || '')}”</div>
              <div class="lr-meta">${esc(r.course?.title || '')} · ${timeAgo(r.completedAt)} · ${pctOf(r.effectiveScore ?? r.score, r.maxScore)}%</div>
            </div>
          </div>`).join('') : '<div class="text-3 small">No activity yet</div>'}
      </div>
    </div>

    <h3 style="font-size:15px;font-weight:700;margin:28px 0 14px">Quick Actions</h3>
    <div class="flex flex-wrap">
      <button class="btn btn-primary" onclick="location.hash='#/admin/users'">${icon('user', 15)} Manage Users</button>
      <button class="btn btn-secondary" onclick="location.hash='#/admin/courses'">${icon('book-open', 15)} Manage Courses</button>
      <button class="btn btn-secondary" onclick="location.hash='#/admin/quiz-overview'">${icon('timer', 15)} Quiz Overview</button>
      <button class="btn btn-secondary" onclick="location.hash='#/admin/reports'">${icon('bar-chart', 15)} Reports &amp; Analytics</button>
    </div>`;
  const ac = document.getElementById('adminCols');
  if (ac) { const check = () => ac.style.gridTemplateColumns = window.innerWidth < 980 ? '1fr' : '1fr 1fr'; check(); window.addEventListener('resize', check); }
}

/* ---------- User Management ---------- */
async function viewAdminUsers(presetRole = '') {
  shell('admin', '#/admin/users', [{ label: 'User Management' }]);
  const view = document.getElementById('view');
  view.innerHTML = `<div class="loading-page"><div><div class="spinner"></div></div></div>`;
  const { users } = await API.get('/api/admin/users');

  let query = '';
  let roleFilter = presetRole || '';
  let sortKey = 'name';
  let sortDir = 1;
  let page = 1;
  const perPage = 8;

  function render() {
    let rows = users.filter(u =>
      (u.name || '').toLowerCase().includes(query.toLowerCase()) ||
      (u.email || '').toLowerCase().includes(query.toLowerCase()) ||
      u.role.includes(query.toLowerCase()));
    if (roleFilter) rows = rows.filter(u => u.role === roleFilter);
    rows = rows.slice().sort((a, b) => {
      const va = sortKey === 'createdAt' ? new Date(a[sortKey]) : (a[sortKey] || '');
      const vb = sortKey === 'createdAt' ? new Date(b[sortKey]) : (b[sortKey] || '');
      return (va > vb ? 1 : va < vb ? -1 : 0) * sortDir;
    });
    const totalPages = Math.max(1, Math.ceil(rows.length / perPage));
    page = Math.min(page, totalPages);
    const pageRows = rows.slice((page - 1) * perPage, page * perPage);

    view.innerHTML = `
      <div class="page-head">
        <div><h1>User Management</h1><div class="page-sub">${users.length} users registered</div></div>
        <div class="page-actions"><button class="btn btn-primary" id="addUserBtn">${icon('plus', 15)} Add User</button></div>
      </div>
      <div class="toolbar">
        <div class="search-box">
          <span class="search-ico">${icon('search', 16)}</span>
          <input class="input" id="userSearch" placeholder="Search by name, email or role…" value="${esc(query)}"/>
        </div>
        <div class="flex">
          ${icon('filter', 15)}
          <select class="select" id="roleFilter" style="width:auto">
            <option value="">All roles</option>
            ${['student', 'faculty', 'admin'].map(r => `<option value="${r}" ${roleFilter === r ? 'selected' : ''}>${r}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="card table-wrap"><table class="table">
        <thead><tr>
          <th class="sortable" data-sort="name">Name ${sortKey === 'name' ? (sortDir > 0 ? '↑' : '↓') : ''}</th>
          <th>Email</th>
          <th class="sortable" data-sort="role">Role ${sortKey === 'role' ? (sortDir > 0 ? '↑' : '↓') : ''}</th>
          <th class="sortable" data-sort="createdAt">Joined ${sortKey === 'createdAt' ? (sortDir > 0 ? '↑' : '↓') : ''}</th>
          <th></th>
        </tr></thead>
        <tbody>${pageRows.length ? pageRows.map(u2 => `
          <tr>
            <td><div class="flex">${avatarHtml(u2, 'sm')}<span class="cell-title">${esc(u2.name)}</span></div></td>
            <td class="text-3">${esc(u2.email)}</td>
            <td>
              <select class="select" data-role="${u2._id}" style="width:auto;padding:5px 8px;font-size:12.5px">
                ${['student', 'faculty', 'admin'].map(r => `<option value="${r}" ${u2.role === r ? 'selected' : ''}>${r}</option>`).join('')}
              </select>
            </td>
            <td class="text-3">${u2.createdAt ? new Date(u2.createdAt).toLocaleDateString('en-IN') : '—'}</td>
            <td><div class="row-actions">
              <button class="btn-icon" data-deluser="${u2._id}" title="Delete user">${icon('trash', 16)}</button>
            </div></td>
          </tr>`).join('') : `<tr><td colspan="5" class="text-3">No users match your search</td></tr>`}</tbody>
      </table>
      <div class="table-pagination">
        <span>Showing ${pageRows.length ? (page - 1) * perPage + 1 : 0}–${(page - 1) * perPage + pageRows.length} of ${rows.length}</span>
        <div class="pager">
          <button data-page="prev" ${page <= 1 ? 'disabled' : ''}>‹</button>
          ${Array.from({ length: totalPages }, (_, i) => `<button data-page="${i + 1}" class="${i + 1 === page ? 'active' : ''}">${i + 1}</button>`).join('')}
          <button data-page="next" ${page >= totalPages ? 'disabled' : ''}>›</button>
        </div>
      </div>`;

    // wire events
    const si = view.querySelector('#userSearch');
    si.oninput = () => { query = si.value; page = 1; render(); const v = si.value; si.setSelectionRange(v.length, v.length); };
    view.querySelector('#roleFilter').onchange = e => { roleFilter = e.target.value; page = 1; render(); };
    view.querySelectorAll('[data-sort]').forEach(th => th.onclick = () => {
      const k = th.dataset.sort;
      if (sortKey === k) sortDir *= -1; else { sortKey = k; sortDir = 1; }
      render();
    });
    view.querySelectorAll('[data-page]').forEach(b => b.onclick = () => {
      const p = b.dataset.page;
      if (p === 'prev') page--; else if (p === 'next') page++; else page = Number(p);
      render();
    });
    view.querySelectorAll('[data-role]').forEach(sel => sel.onchange = async () => {
      try {
        await API.patch(`/api/admin/users/${sel.dataset.role}`, { role: sel.value });
        const idx = users.findIndex(x => String(x._id) === String(sel.dataset.role));
        if (idx > -1) users[idx].role = sel.value;
        toast(`Role updated to ${sel.value} ✓`, 'success');
      } catch (err) { toast(err.message, 'error'); }
    });
    view.querySelectorAll('[data-deluser]').forEach(b => b.onclick = async () => {
      const u2 = users.find(x => String(x._id) === String(b.dataset.deluser));
      if (await confirmDialog({ title: 'Delete user?', text: `This will permanently delete <b>${esc(u2?.name)}</b>. This action cannot be undone.`, confirmLabel: 'Delete user', danger: true })) {
        await API.del(`/api/admin/users/${b.dataset.deluser}`);
        const idx = users.findIndex(x => String(x._id) === String(b.dataset.deluser));
        if (idx > -1) users.splice(idx, 1);
        toast('User deleted', 'success');
        render();
      }
    });
    view.querySelector('#addUserBtn').onclick = () => addUserModal(users, render);
  }
  render();
}

function addUserModal(users, rerender) {
  const m = modal(`
    <div class="modal-head"><h3>Add User</h3><button class="x" data-x>${icon('x', 18)}</button></div>
    <div class="modal-body">
      <form id="addUserForm" novalidate>
        <div class="field"><label>Full name <span class="req">*</span></label><input class="input" name="name" required placeholder="Full name"/></div>
        <div class="field"><label>Email <span class="req">*</span></label><input class="input" type="email" name="email" required placeholder="you@edu.platform"/></div>
        <div class="field"><label>Password <span class="req">*</span></label><input class="input" type="password" name="password" required minlength="6" placeholder="Minimum 6 characters"/></div>
        <div class="field"><label>Role <span class="req">*</span></label>
          <select class="select" name="role"><option value="student">Student</option><option value="faculty">Faculty</option><option value="admin">Admin</option></select></div>
        <div class="field-error" id="addUserErr" hidden></div>
      </form>
    </div>
    <div class="modal-foot">
      <button class="btn btn-secondary" data-cancel>Cancel</button>
      <button class="btn btn-primary" data-save>${icon('check-circle', 15)} Create user</button>
    </div>`);
  m.querySelector('[data-x]').onclick = () => closeModal(m);
  m.querySelector('[data-cancel]').onclick = () => closeModal(m);
  m.querySelector('[data-save]').onclick = async () => {
    const f = new FormData(m.querySelector('#addUserForm'));
    const errEl = m.querySelector('#addUserErr');
    if (!f.get('name') || !f.get('email') || String(f.get('password')).length < 6) {
      errEl.textContent = 'Name, valid email and a 6+ character password are required'; errEl.hidden = false; return;
    }
    try {
      await API.post('/api/auth/register', { name: f.get('name'), email: f.get('email'), password: f.get('password'), role: f.get('role') });
      closeModal(m); toast('User created ✓', 'success');
      const { users: fresh } = await API.get('/api/admin/users');
      users.length = 0; users.push(...fresh);
      rerender();
    } catch (err) { errEl.textContent = err.message; errEl.hidden = false; }
  };
}

/* ---------- Course Management ---------- */
async function viewAdminCourses(query = '') {
  shell('admin', '#/admin/courses', [{ label: 'Course Management' }]);
  const view = document.getElementById('view');
  view.innerHTML = `<div class="loading-page"><div><div class="spinner"></div></div></div>`;
  const { courses } = await API.get('/api/admin/courses');
  const q = (query || '').trim().toLowerCase();
  const filtered = q
    ? courses.filter(c => (c.title + ' ' + c.code + ' ' + (c.faculty?.name || '')).toLowerCase().includes(q))
    : courses;
  view.innerHTML = `
    <div class="page-head">
      <div><h1>Course Management</h1><div class="page-sub">${courses.length} courses on the platform</div></div>
    </div>
    ${q ? `<div class="toolbar"><div class="search-box" style="max-width:none;flex:1"><span class="search-ico">${icon('search', 16)}</span><input class="input" id="courseSearch" placeholder="Search courses…" value="${esc(query)}"/></div></div>` : ''}
    ${filtered.length ? `<div class="card table-wrap"><table class="table">
      <thead><tr><th>Course</th><th>Faculty</th><th>Created</th><th></th></tr></thead>
      <tbody>${filtered.map(c => `
        <tr>
          <td><div class="flex"><div style="width:10px;height:34px;border-radius:4px;background:${c.color};flex-shrink:0"></div>
            <div><div class="cell-title">${esc(c.title)}</div><div class="cell-sub">${esc(c.code)}</div></div></div></td>
          <td><div class="flex">${avatarHtml(c.faculty || { name: '?' }, 'sm')}<span>${esc(c.faculty?.name || '—')}</span></div></td>
          <td class="text-3">${c.createdAt ? new Date(c.createdAt).toLocaleDateString('en-IN') : '—'}</td>
          <td><div class="row-actions">
            <button class="btn btn-secondary btn-sm" onclick="location.hash='#/faculty/course/${c._id}'">View</button>
            <button class="btn-icon" data-delcourse="${c._id}" title="Delete course">${icon('trash', 16)}</button>
          </div></td>
        </tr>`).join('')}</tbody>
    </table></div>` : emptyState({ icon: q ? 'search' : 'book-open', title: q ? 'No matching courses' : 'No courses', text: q ? `Nothing matches "${esc(query)}".` : 'No courses have been created yet.' })}`;
  if (q) {
    const si = document.getElementById('courseSearch');
    si.focus();
    si.addEventListener('input', () => {
      const v = si.value.trim().toLowerCase();
      view.querySelectorAll('tbody tr').forEach(row => {
        row.style.display = (!v || row.textContent.toLowerCase().includes(v)) ? '' : 'none';
      });
    });
  }
  view.querySelectorAll('[data-delcourse]').forEach(b => b.onclick = async () => {
    const c = courses.find(x => String(x._id) === String(b.dataset.delcourse));
    if (await confirmDialog({ title: 'Delete course?', text: `This will permanently delete <b>${esc(c?.title)}</b> and ALL its modules, quizzes, attempts and submissions.`, confirmLabel: 'Delete course', danger: true })) {
      await API.del(`/api/admin/courses/${b.dataset.delcourse}`);
      toast('Course deleted', 'success');
      viewAdminCourses();
    }
  });
}

/* ---------- Quiz Overview ---------- */
async function viewAdminQuizOverview() {
  shell('admin', '#/admin/quiz-overview', [{ label: 'Quiz Overview' }]);
  const view = document.getElementById('view');
  view.innerHTML = `<div class="loading-page"><div><div class="spinner"></div></div></div>`;
  const { courses } = await API.get('/api/admin/courses');
  const all = [];
  for (const c of courses) {
    const { quizzes } = await API.get(`/api/courses/${c._id}/quizzes`);
    for (const q of quizzes) {
      const { attempts } = await API.get(`/api/quizzes/${q._id}/attempts`);
      const submitted = attempts.filter(a => a.completedAt);
      const avg = submitted.length ? Math.round(submitted.reduce((s, a) => s + pctOf(a.effectiveScore ?? a.score, a.maxScore), 0) / submitted.length) : null;
      all.push({ ...q, course: c, attempts: submitted.length, avg });
    }
  }
  view.innerHTML = `
    <div class="page-head">
      <div><h1>Quiz Overview</h1><div class="page-sub">${all.length} quizzes across ${courses.length} courses</div></div>
    </div>
    ${all.length ? `<div class="card table-wrap"><table class="table">
      <thead><tr><th>Quiz</th><th>Course</th><th>Questions</th><th>Time</th><th>Attempts</th><th>Avg Score</th></tr></thead>
      <tbody>${all.map(q => `
        <tr>
          <td><div class="cell-title">${esc(q.title)}</div><div class="cell-sub">${esc(q.description || '')}</div></td>
          <td>${esc(q.course.title)}<div class="cell-sub">${esc(q.course.code)}</div></td>
          <td>${q.questions.length}</td>
          <td>${q.timeLimit} min</td>
          <td>${q.attempts}</td>
          <td>${q.avg != null ? badge(q.avg + '%', q.avg >= 70 ? 'success' : q.avg >= 40 ? 'warning' : 'danger') : '<span class="text-3">—</span>'}</td>
        </tr>`).join('')}</tbody>
    </table></div>` : emptyState({ icon: 'timer', title: 'No quizzes', text: 'No quizzes have been created yet.' })}`;
}

/* ---------- Reports & Analytics ---------- */
async function viewAdminReports() {
  shell('admin', '#/admin/reports', [{ label: 'Reports & Analytics' }]);
  const view = document.getElementById('view');
  view.innerHTML = `<div class="loading-page"><div><div class="spinner"></div></div></div>`;
  const a = await API.get('/api/analytics/platform');

  view.innerHTML = `
    <div class="page-head">
      <div><h1>Reports &amp; Analytics</h1><div class="page-sub">Platform-wide insights</div></div>
    </div>
    <div class="grid cols-2" id="repCols">
      <div class="chart-box">
        <h4>Platform Distribution</h4>
        <div class="csub">Users, courses and quizzes</div>
        ${barRow('Students', a.users ? Math.round(a.students / a.users * 100) : 0, '#0284C7')}
        ${barRow('Faculty', a.users ? Math.round(a.faculty / a.users * 100) : 0, '#D97706')}
        ${barRow('Courses', a.courses ? 100 : 0, '#059669')}
        ${barRow('Quizzes', a.courses ? Math.round(a.quizzes / Math.max(a.courses, 1) * 25) : 0, '#4F46E5')}
      </div>
      <div class="chart-box">
        <h4>Content &amp; Activity</h4>
        <div class="csub">Modules, attempts and submissions</div>
        ${barRow('Modules', 100, '#4F46E5')}
        ${barRow('Quiz Attempts', a.attempts ? Math.min(100, a.attempts * 8) : 0, '#059669')}
        ${barRow('Assignments', a.submissions ? Math.min(100, a.submissions * 12) : 0, '#0284C7')}
        ${barRow('Plagiarism Flags', a.submissions ? Math.round(a.flagged / a.submissions * 100) : 0, '#DC2626')}
      </div>
    </div>
    <h3 style="font-size:15px;font-weight:700;margin:28px 0 14px">Recent Platform Activity</h3>
    <div class="card table-wrap"><table class="table">
      <thead><tr><th>Student</th><th>Quiz</th><th>Course</th><th>Score</th><th>Completed</th></tr></thead>
      <tbody>${a.recent.length ? a.recent.map(r => {
        const pct = pctOf(r.effectiveScore ?? r.score, r.maxScore);
        return `<tr>
          <td><div class="flex">${avatarHtml(r.student || { name: '?' }, 'sm')}<span class="cell-title">${esc(r.student?.name || '')}</span></div></td>
          <td>${esc(r.quiz?.title || '')}</td>
          <td>${esc(r.course?.title || '')}</td>
          <td>${badge(pct + '%', pct >= 70 ? 'success' : pct >= 40 ? 'warning' : 'danger')}</td>
          <td class="text-3">${timeAgo(r.completedAt)}</td>
        </tr>`;
      }).join('') : '<tr><td colspan="5" class="text-3">No activity yet</td></tr>'}</tbody>
    </table></div>`;
  const rc = document.getElementById('repCols');
  if (rc) { const check = () => rc.style.gridTemplateColumns = window.innerWidth < 980 ? '1fr' : '1fr 1fr'; check(); window.addEventListener('resize', check); }
}

/* ---------- System Settings (requires backend endpoints — honestly marked) ---------- */
function viewAdminSettings() {
  shell('admin', '#/admin/settings', [{ label: 'System Settings' }]);
  const view = document.getElementById('view');
  view.innerHTML = `
    <div class="page-head">
      <div><h1>System Settings</h1><div class="page-sub">Platform configuration</div></div>
    </div>
    <div class="card"><div class="card-body">
      ${alertBox('info', 'System settings require backend configuration endpoints (e.g. <code>PATCH /api/admin/settings</code>) which are not part of the current API. The backend, database and authentication system are intentionally left untouched in this UI redesign.')}
      <div class="kv-table mt16">
        <div class="kv"><span class="k">Database</span><span class="v">MongoDB · <code>elearning</code></span></div>
        <div class="kv"><span class="k">Authentication</span><span class="v">JWT (7-day expiry)</span></div>
        <div class="kv"><span class="k">Session storage</span><span class="v">Browser (localStorage / sessionStorage)</span></div>
        <div class="kv"><span class="k">File uploads</span><span class="v">Enabled · max 100 MB</span></div>
        <div class="kv"><span class="k">Plagiarism threshold</span><span class="v">50% shingle similarity</span></div>
        <div class="kv"><span class="k">Quiz integrity</span><span class="v">Time-bound · back-navigation blocked</span></div>
      </div>
    </div></div>`;
}

/* ---------- Admin Profile ---------- */
function viewAdminProfile() {
  shell('admin', '#/admin/profile', [{ label: 'Profile' }]);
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
