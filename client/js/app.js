/* ============ App shell (sidebar + topbar) + hash router ============ */

const NAV = {
  student: [
    { section: 'Menu' },
    { hash: '#/student', label: 'Dashboard', icon: 'dashboard', title: 'Student Dashboard' },
    { hash: '#/student/courses', label: 'My Courses', icon: 'book-open', title: 'My Courses' },
    { hash: '#/student/materials', label: 'Learning Materials', icon: 'layers', title: 'Learning Materials' },
    { hash: '#/student/quizzes', label: 'Available Quizzes', icon: 'timer', title: 'Available Quizzes' },
    { section: 'Track' },
    { hash: '#/student/results', label: 'My Results', icon: 'award', title: 'My Results' },
    { hash: '#/student/progress', label: 'My Progress', icon: 'trending-up', title: 'My Progress' },
    { section: 'Account' },
    { hash: '#/student/profile', label: 'Profile', icon: 'user', title: 'Profile' },
  ],
  faculty: [
    { section: 'Menu' },
    { hash: '#/faculty', label: 'Dashboard', icon: 'dashboard', title: 'Faculty Dashboard' },
    { hash: '#/faculty/courses', label: 'My Courses', icon: 'book-open', title: 'My Courses' },
    { hash: '#/faculty/courses', label: 'Course Management', icon: 'folder', title: 'Course Management' },
    { hash: '#/faculty/quiz-management', label: 'Quiz Management', icon: 'list-checks', title: 'Quiz Management' },
    { hash: '#/faculty/performance', label: 'Student Performance', icon: 'trending-up', title: 'Student Performance' },
    { hash: '#/faculty/reports', label: 'Reports', icon: 'bar-chart', title: 'Reports' },
    { section: 'Account' },
    { hash: '#/faculty/profile', label: 'Profile', icon: 'user', title: 'Profile' },
  ],
  admin: [
    { section: 'Menu' },
    { hash: '#/admin', label: 'Dashboard', icon: 'dashboard', title: 'Admin Dashboard' },
    { hash: '#/admin/users', label: 'User Management', icon: 'users', title: 'User Management' },
    { hash: '#/admin/users?role=student', label: 'Student Management', icon: 'user', title: 'Student Management' },
    { hash: '#/admin/users?role=faculty', label: 'Faculty Management', icon: 'clipboard-list', title: 'Faculty Management' },
    { hash: '#/admin/courses', label: 'Course Management', icon: 'book-open', title: 'Course Management' },
    { hash: '#/admin/quiz-overview', label: 'Quiz Overview', icon: 'timer', title: 'Quiz Overview' },
    { hash: '#/admin/reports', label: 'Reports & Analytics', icon: 'bar-chart', title: 'Reports & Analytics' },
    { hash: '#/admin/settings', label: 'System Settings', icon: 'settings', title: 'System Settings' },
    { section: 'Account' },
    { hash: '#/admin/profile', label: 'Profile', icon: 'user', title: 'Profile' },
  ],
};

const HOME = { student: '#/student', faculty: '#/faculty', admin: '#/admin' };

function isNavActive(active, hash) {
  if (active === hash) return true;
  const [aBase] = active.split('?');
  const [hBase] = hash.split('?');
  if (hBase === HOME[store.user?.role]) return false;
  return aBase.startsWith(hBase);
}

function navTitle(nav, active) {
  const item = nav.find(n => n.hash && isNavActive(active, n.hash));
  return item?.title || item?.label || 'Dashboard';
}

function shell(role, active, crumbs = []) {
  const user = store.user;
  const nav = NAV[role] || [];
  const home = HOME[role];
  const title = navTitle(nav, active) || crumbs[0]?.label || 'Dashboard';
  const searchPlaceholder = role === 'student' ? 'Search your courses…' : 'Search…';
  const collapsed = localStorage.getItem('sb-collapsed') === '1';

  document.getElementById('app').innerHTML = `
  <div class="app-shell ${collapsed ? 'collapsed' : ''}" id="appShell">
    <aside class="sidebar" id="sidebar">
      <div class="sb-brand">
        <div class="brand-mark">${icon('graduation-cap', 19)}</div>
        <div class="brand-name">EduPlatform<small>Learning Management</small></div>
        <button class="sb-collapse" id="collapseBtn" aria-label="Collapse sidebar" title="Collapse sidebar">${icon('chevrons-left', 17)}</button>
      </div>
      <nav class="sb-nav">
        ${nav.map(item => item.section
          ? `<div class="sb-section">${item.section}</div>`
          : `<button class="sb-item ${isNavActive(active, item.hash) ? 'active' : ''}" data-go="${item.hash}" title="${item.label}">
              ${icon(item.icon, 17)} <span class="sb-label">${item.label}</span>
            </button>`).join('')}
        <div class="sb-section">Session</div>
        <button class="sb-item" id="sbLogout" title="Sign out">
          ${icon('log-out', 17)} <span class="sb-label">Sign out</span>
        </button>
      </nav>
      <div class="sb-footer">
        <button class="sb-user" data-go="#/${role}/profile">
          ${avatarHtml(user, 'sm')}
          <span class="sb-user-info">
            <span class="n">${esc(user.name)}</span>
            <span class="e">${esc(user.email)}</span>
          </span>
        </button>
      </div>
    </aside>

    <div class="drawer-overlay" id="drawerOverlay"></div>

    <div class="app-main">
      <header class="topbar">
        <button class="tb-hamburger" id="hamburger" aria-label="Open menu">${icon('menu', 20)}</button>
        <div class="tb-title">${esc(title)}</div>
        <div class="tb-spacer"></div>
        <div class="tb-search">
          <span class="search-ico">${icon('search', 16)}</span>
          <input class="input" id="tnSearch" placeholder="${searchPlaceholder}" aria-label="Search"/>
          <kbd>↵</kbd>
        </div>
        <div class="user-menu">
          <button class="user-menu-trigger" id="umTrigger" aria-haspopup="true">
            ${avatarHtml(user, 'sm')}
            <span class="um-name">${esc(user.name.split(' ')[0])}</span>
            <span class="um-chevron">${icon('chevron-down', 15)}</span>
          </button>
          <div class="user-menu-dropdown" id="umDropdown" role="menu">
            <div class="umd-header">
              <div class="n">${esc(user.name)}</div>
              <div class="e">${esc(user.email)}</div>
            </div>
            <button class="dropdown-item" data-go="#/${role}/profile">${icon('user', 16)} Profile</button>
            <button class="dropdown-item" data-go="${home}">${icon('dashboard', 16)} Dashboard</button>
            <button class="dropdown-item danger" id="logoutBtn">${icon('log-out', 16)} Sign out</button>
          </div>
        </div>
      </header>
      <main class="content" id="view"></main>
    </div>
  </div>`;

  // navigation
  document.querySelectorAll('[data-go]').forEach(el => {
    el.addEventListener('click', () => { location.hash = el.dataset.go; closeDrawer(); });
  });

  // sidebar collapse (desktop)
  const appShell = document.getElementById('appShell');
  document.getElementById('collapseBtn').onclick = () => {
    const nowCollapsed = appShell.classList.toggle('collapsed');
    localStorage.setItem('sb-collapsed', nowCollapsed ? '1' : '0');
  };

  // mobile drawer
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('drawerOverlay');
  document.getElementById('hamburger').onclick = () => { sidebar.classList.add('open'); overlay.classList.add('show'); };
  overlay.onclick = closeDrawer;
  function closeDrawer() { sidebar.classList.remove('open'); overlay.classList.remove('show'); }

  // user dropdown
  const trigger = document.getElementById('umTrigger');
  const dropdown = document.getElementById('umDropdown');
  trigger.onclick = e => { e.stopPropagation(); dropdown.classList.toggle('open'); };
  document.addEventListener('click', e => { if (!dropdown.contains(e.target)) dropdown.classList.remove('open'); });

  // sign out (sidebar + dropdown)
  const doLogout = () => { if (quizSession) endQuizSession(); store.logout(); };
  document.getElementById('logoutBtn').onclick = doLogout;
  document.getElementById('sbLogout').onclick = doLogout;

  // topbar search → courses page with filter
  const search = document.getElementById('tnSearch');
  if (search) {
    search.addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        const q = search.value.trim();
        if (role === 'student') location.hash = '#/student/courses' + (q ? '?q=' + encodeURIComponent(q) : '');
        else if (role === 'faculty') location.hash = '#/faculty/courses' + (q ? '?q=' + encodeURIComponent(q) : '');
        else if (role === 'admin') location.hash = '#/admin/courses' + (q ? '?q=' + encodeURIComponent(q) : '');
      }
    });
  }
}

/* ---------- Route dispatch ---------- */
function studentRoute(parts, query) {
  switch (parts[1]) {
    case undefined: viewStudentDashboard(); break;
    case 'courses': viewStudentCourses((query || '').replace(/^q=/, '')); break;
    case 'materials': viewStudentMaterials(); break;
    case 'quizzes': viewStudentQuizzes(); break;
    case 'results': viewStudentResults(); break;
    case 'progress': viewStudentProgress(); break;
    case 'profile': viewStudentProfile(); break;
    case 'course': viewCourse(parts[2]); break;
    case 'result': viewResult(parts[2]); break;
    default: viewStudentDashboard();
  }
}
function facultyRoute(parts, query) {
  switch (parts[1]) {
    case undefined: viewFacultyDashboard(); break;
    case 'courses': viewFacultyCourses((query || '').replace(/^q=/, '')); break;
    case 'course': viewFacultyCourse(parts[2]); break;
    case 'quiz': viewFacultyQuiz(parts[2]); break;
    case 'quiz-management': viewFacultyQuizManagement(); break;
    case 'performance': viewFacultyPerformance(); break;
    case 'reports': viewFacultyReports(); break;
    case 'profile': viewFacultyProfile(); break;
    default: viewFacultyDashboard();
  }
}
function adminRoute(parts, query) {
  switch (parts[1]) {
    case undefined: viewAdminDashboard(); break;
    case 'users': viewAdminUsers((query || '').replace(/^role=/, '')); break;
    case 'courses': viewAdminCourses((query || '').replace(/^q=/, '')); break;
    case 'quiz-overview': viewAdminQuizOverview(); break;
    case 'reports': viewAdminReports(); break;
    case 'settings': viewAdminSettings(); break;
    case 'profile': viewAdminProfile(); break;
    default: viewAdminDashboard();
  }
}

async function route() {
  const hash = location.hash || '#/login';
  const [path, query] = hash.slice(1).split('?');
  const parts = path.split('/').filter(Boolean);
  const role = store.user?.role;

  // auth guards
  if (!store.user && parts[0] !== 'login' && parts[0] !== 'register') { location.hash = '#/login'; return; }
  if (store.user && (parts[0] === 'login' || parts[0] === 'register')) { goHome(); return; }

  // role guards (server enforces these too — never rely on hiding links alone)
  if (role === 'student' && (parts[0] === 'faculty' || parts[0] === 'admin')) { location.hash = '#/student'; return; }
  if (role === 'faculty' && parts[0] === 'admin') { location.hash = '#/faculty'; return; }
  if ((role === 'faculty' || role === 'admin') && parts[0] === 'student' && parts[1] && parts[1] !== 'result') {
    location.hash = HOME[role]; return;
  }

  try {
    if (!store.user) {
      if (parts[0] === 'register') viewRegister(); else viewLogin();
      return;
    }
    switch (parts[0]) {
      case 'student': studentRoute(parts, query); break;
      case 'faculty': facultyRoute(parts, query); break;
      case 'admin': adminRoute(parts, query); break;
      case 'quiz': startQuiz(parts[1]); break;
      // legacy route redirects
      case 'courses': location.hash = '#/student/courses'; break;
      case 'course': location.hash = '#/student/course/' + (parts[1] || ''); break;
      case 'my-results': location.hash = '#/student/results'; break;
      case 'result': location.hash = '#/student/result/' + (parts[1] || ''); break;
      default: goHome();
    }
  } catch (err) {
    document.getElementById('app').innerHTML = `
      <div style="min-height:100vh;display:grid;place-items:center">
        <div class="card" style="max-width:440px;margin:20px">
          <div class="empty">
            <div class="empty-ico">${icon('alert-triangle', 28)}</div>
            <h3>Something went wrong</h3>
            <p>${esc(err.message)}</p>
            <button class="btn btn-primary" onclick="location.hash='${HOME[role]}'">Back to dashboard</button>
          </div>
        </div>
      </div>`;
  }
}

window.addEventListener('hashchange', route);
route();
