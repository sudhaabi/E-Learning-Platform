/* API client + auth store + remember-me */
const API = {
  token() {
    return localStorage.getItem('token') || sessionStorage.getItem('token');
  },
  async request(method, url, body, isForm) {
    const opts = { method, headers: {} };
    const token = this.token();
    if (token) opts.headers.Authorization = 'Bearer ' + token;
    if (body !== undefined) {
      if (isForm) opts.body = body;
      else { opts.headers['Content-Type'] = 'application/json'; opts.body = JSON.stringify(body); }
    }
    const res = await fetch(url, opts);
    let data = null;
    try { data = await res.json(); } catch (e) { /* non-json */ }
    if (!res.ok) {
      const err = new Error(data?.error || `Request failed (${res.status})`);
      err.status = res.status; err.data = data; throw err;
    }
    return data;
  },
  get(url) { return this.request('GET', url); },
  post(url, body, isForm) { return this.request('POST', url, body, isForm); },
  patch(url, body) { return this.request('PATCH', url, body); },
  del(url) { return this.request('DELETE', url); },
};

const store = {
  user: JSON.parse(localStorage.getItem('user') || sessionStorage.getItem('user') || 'null'),
  setAuth(token, user, remember = true) {
    localStorage.removeItem('token'); sessionStorage.removeItem('token');
    localStorage.removeItem('user'); sessionStorage.removeItem('user');
    const s = remember ? localStorage : sessionStorage;
    s.setItem('token', token);
    s.setItem('user', JSON.stringify(user));
    store.user = user;
  },
  logout() {
    localStorage.removeItem('token'); sessionStorage.removeItem('token');
    localStorage.removeItem('user'); sessionStorage.removeItem('user');
    store.user = null;
    location.hash = '#/login';
  },
  isFaculty() { return store.user && (store.user.role === 'faculty' || store.user.role === 'admin'); },
  isAdmin() { return store.user && store.user.role === 'admin'; },
};
