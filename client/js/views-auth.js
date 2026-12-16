/* ============ Auth views: login & register (redesigned) ============ */

function viewLogin(error, values = {}) {
  const app = document.getElementById('app');
  app.innerHTML = `
  <div class="auth-page">
    <div class="auth-visual">
      <div class="orb orb-1"></div><div class="orb orb-2"></div><div class="orb orb-3"></div>
      <div class="av-brand"><div class="brand-mark">${icon('graduation-cap', 22)}</div><span>EduPlatform</span></div>
      <h1>Learn. <span class="accent">Assess.</span><br/>Succeed.</h1>
      <p class="av-desc">Everything you need to learn, teach, and grow in one intelligent platform.</p>
      <div class="av-features">
        <span><span class="af-ico">${icon('book-open', 15)}</span>Course and learning material management</span>
        <span><span class="af-ico">${icon('timer', 15)}</span>Timed quizzes with automatic grading</span>
        <span><span class="af-ico">${icon('trending-up', 15)}</span>Student progress tracking and analytics</span>
      </div>
      <div class="av-footer">© 2026 EduPlatform · Department of Computer Science &amp; Engineering</div>
    </div>
    <div class="auth-form-side">
      <div class="auth-card">
        <div class="ac-logo">
          <div class="brand-mark">${icon('graduation-cap', 20)}</div>
          <div><div class="n">EduPlatform</div><div class="s">Sign in to your account</div></div>
        </div>
        <h2>Welcome back</h2>
        <div class="ac-sub">Enter your credentials to continue.</div>
        ${error ? alertBox('error', esc(error)) : ''}
        <form id="loginForm" novalidate>
          <div class="field">
            <label for="li-email">Email address <span class="req">*</span></label>
            <div class="input-wrap">
              <input class="input" id="li-email" type="email" name="email" value="${esc(values.email || '')}" placeholder="you@edu.platform" autocomplete="email"/>
              <span class="input-toggle" style="pointer-events:none">${icon('mail', 16)}</span>
            </div>
            <div class="field-error" id="li-email-err" hidden></div>
          </div>
          <div class="field">
            <label for="li-password">Password <span class="req">*</span></label>
            <div class="input-wrap">
              <input class="input" id="li-password" type="password" name="password" placeholder="Enter your password" autocomplete="current-password"/>
              <button type="button" class="input-toggle" id="li-toggle" aria-label="Show password">${icon('eye', 16)}</button>
            </div>
            <div class="field-error" id="li-password-err" hidden></div>
          </div>
          <div class="flex-between" style="margin-bottom:20px">
            <label class="checkbox-row"><input type="checkbox" name="remember" ${values.remember !== false ? 'checked' : ''}/> Remember me</label>
            <button type="button" class="btn btn-ghost btn-sm" id="forgotBtn" style="padding:4px 8px">Forgot password?</button>
          </div>
          <button class="btn btn-primary btn-block btn-lg" type="submit" id="li-submit">
            <span class="btn-label">Sign In</span>
          </button>
        </form>
        <div class="ac-footer">New to EduPlatform? <a href="#/register">Create an account</a></div>
        <div class="ac-demo">
          <b>Demo accounts</b> — password: <code>password123</code><br/>
          student@edu.platform &nbsp;·&nbsp; faculty@edu.platform &nbsp;·&nbsp; admin@edu.platform
        </div>
      </div>
    </div>
  </div>`;

  // show/hide password
  const pw = document.getElementById('li-password');
  document.getElementById('li-toggle').onclick = () => {
    const show = pw.type === 'password';
    pw.type = show ? 'text' : 'password';
    document.getElementById('li-toggle').innerHTML = icon(show ? 'eye-off' : 'eye', 16);
  };

  // forgot password — requires backend endpoint that doesn't exist
  document.getElementById('forgotBtn').onclick = () => {
    modal(`
      <div class="modal-head"><h3>Forgot password?</h3><button class="x" data-x>${icon('x', 18)}</button></div>
      <div class="modal-body">
        ${alertBox('info', 'Password reset is not configured on the backend for this deployment. Contact your platform administrator to reset your credentials.')}
        <div class="field"><label>Email address</label><input class="input" type="email" placeholder="you@edu.platform" disabled/></div>
      </div>
      <div class="modal-foot"><button class="btn btn-secondary" data-close>Close</button></div>`);
    const m = document.querySelector('.modal-back:last-child');
    m.querySelector('[data-x]').onclick = () => closeModal(m);
    m.querySelector('[data-close]').onclick = () => closeModal(m);
  };

  // validation + submit
  document.getElementById('loginForm').onsubmit = async e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const email = String(f.get('email') || '').trim();
    const password = String(f.get('password') || '');
    let ok = true;
    const setErr = (id, msg) => {
      const el = document.getElementById(id);
      el.textContent = msg; el.hidden = !msg;
      el.previousElementSibling && (el.previousElementSibling.querySelector ? null : null);
      const input = el.parentElement.querySelector('.input');
      input && input.classList.toggle('invalid', !!msg);
      if (msg) ok = false;
    };
    setErr('li-email-err', !email ? 'Email is required' : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? 'Enter a valid email address' : '');
    setErr('li-password-err', !password ? 'Password is required' : '');
    if (!ok) return;

    const btn = document.getElementById('li-submit');
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner white"></span> Signing in…';
    try {
      const data = await API.post('/api/auth/login', { email, password });
      store.setAuth(data.token, data.user, f.get('remember') !== null);
      toast(`Welcome back, ${data.user.name.split(' ')[0]} 👋`, 'success');
      goHome();
    } catch (err) {
      viewLogin(err.message, { email, remember: true });
    }
  };
}

function viewRegister(error, values = {}) {
  const app = document.getElementById('app');
  app.innerHTML = `
  <div class="auth-page">
    <div class="auth-visual">
      <div class="orb orb-1"></div><div class="orb orb-2"></div><div class="orb orb-3"></div>
      <div class="av-brand"><div class="brand-mark">${icon('graduation-cap', 22)}</div><span>EduPlatform</span></div>
      <h1>Create your<br/><span class="accent">learning account</span></h1>
      <p class="av-desc">Join the platform and get instant access to courses, quizzes, and progress tracking.</p>
      <div class="av-features">
        <span><span class="af-ico">${icon('user', 14)}</span>Students — access content &amp; attempt quizzes</span>
        <span><span class="af-ico">${icon('clipboard-list', 14)}</span>Faculty — upload content, create quizzes, grade</span>
        <span><span class="af-ico">${icon('settings', 14)}</span>Admin — manage users, courses &amp; analytics</span>
      </div>
      <div class="av-footer">© 2026 EduPlatform · Department of Computer Science &amp; Engineering</div>
    </div>
    <div class="auth-form-side">
      <div class="auth-card">
        <div class="ac-logo">
          <div class="brand-mark">${icon('graduation-cap', 20)}</div>
          <div><div class="n">EduPlatform</div><div class="s">Create a new account</div></div>
        </div>
        <h2>Sign up</h2>
        <div class="ac-sub">Fill in your details to get started</div>
        ${error ? alertBox('error', esc(error)) : ''}
        <form id="regForm" novalidate>
          <div class="field">
            <label for="rg-name">Full name <span class="req">*</span></label>
            <input class="input" id="rg-name" type="text" name="name" value="${esc(values.name || '')}" placeholder="Your full name" autocomplete="name"/>
            <div class="field-error" id="rg-name-err" hidden></div>
          </div>
          <div class="field">
            <label for="rg-email">Email address <span class="req">*</span></label>
            <input class="input" id="rg-email" type="email" name="email" value="${esc(values.email || '')}" placeholder="you@edu.platform" autocomplete="email"/>
            <div class="field-error" id="rg-email-err" hidden></div>
          </div>
          <div class="field">
            <label for="rg-password">Password <span class="req">*</span></label>
            <div class="input-wrap">
              <input class="input" id="rg-password" type="password" name="password" placeholder="At least 6 characters" autocomplete="new-password"/>
              <button type="button" class="input-toggle" id="rg-toggle" aria-label="Show password">${icon('eye', 16)}</button>
            </div>
            <div class="form-hint">Minimum 6 characters</div>
            <div class="field-error" id="rg-password-err" hidden></div>
          </div>
          <div class="field">
            <label>I am a… <span class="req">*</span></label>
            <div class="role-picker">
              <label><input type="radio" name="role" value="student" ${values.role !== 'faculty' && values.role !== 'admin' ? 'checked' : ''}/>Student</label>
              <label><input type="radio" name="role" value="faculty" ${values.role === 'faculty' ? 'checked' : ''}/>Faculty</label>
              <label><input type="radio" name="role" value="admin" ${values.role === 'admin' ? 'checked' : ''}/>Admin</label>
            </div>
          </div>
          <button class="btn btn-primary btn-block btn-lg" type="submit" id="rg-submit"><span class="btn-label">Create Account</span></button>
        </form>
        <div class="ac-footer">Already have an account? <a href="#/login">Sign in</a></div>
      </div>
    </div>
  </div>
  <style>
    .role-picker { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
    .role-picker label { border: 1.5px solid var(--border-strong); border-radius: var(--radius-sm); padding: 11px 6px; text-align: center; font-size: 13px; font-weight: 600; cursor: pointer; color: var(--text-2); transition: all .13s; }
    .role-picker label:hover { border-color: var(--primary); }
    .role-picker input { display: none; }
    .role-picker label:has(input:checked) { border-color: var(--primary); color: var(--primary-darker); background: var(--primary-light); }
  </style>`;

  const pw = document.getElementById('rg-password');
  document.getElementById('rg-toggle').onclick = () => {
    const show = pw.type === 'password';
    pw.type = show ? 'text' : 'password';
    document.getElementById('rg-toggle').innerHTML = icon(show ? 'eye-off' : 'eye', 16);
  };

  document.getElementById('regForm').onsubmit = async e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const name = String(f.get('name') || '').trim();
    const email = String(f.get('email') || '').trim();
    const password = String(f.get('password') || '');
    let ok = true;
    const setErr = (id, msg) => {
      const el = document.getElementById(id);
      el.textContent = msg; el.hidden = !msg;
      const input = el.parentElement.querySelector('.input');
      input && input.classList.toggle('invalid', !!msg);
      if (msg) ok = false;
    };
    setErr('rg-name-err', !name ? 'Name is required' : '');
    setErr('rg-email-err', !email ? 'Email is required' : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? 'Enter a valid email address' : '');
    setErr('rg-password-err', !password ? 'Password is required' : password.length < 6 ? 'Password must be at least 6 characters' : '');
    if (!ok) return;

    const btn = document.getElementById('rg-submit');
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner white"></span> Creating account…';
    try {
      const data = await API.post('/api/auth/register', { name, email, password, role: f.get('role') });
      store.setAuth(data.token, data.user, true);
      toast('Account created — welcome! 🎉', 'success');
      goHome();
    } catch (err) {
      viewRegister(err.message, { name, email, role: f.get('role') });
    }
  };
}

function goHome() {
  const r = store.user?.role;
  location.hash = r === 'admin' ? '#/admin' : r === 'faculty' ? '#/faculty' : '#/student';
}
