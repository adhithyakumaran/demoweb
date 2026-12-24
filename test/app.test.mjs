import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import handler from '../src/app.mjs';

let server, origin;
before(async () => {
  process.env.SESSION_SECRET = 'test-only-session-secret-not-for-deployment-12345';
  server = createServer(handler).listen(0, '127.0.0.1');
  await once(server, 'listening');
  origin = `http://127.0.0.1:${server.address().port}`;
});
after(async () => { server.close(); server.closeIdleConnections(); await once(server, 'close'); });
const request = (path, options = {}) => fetch(origin + path, { redirect: 'manual', ...options });
const post = (path, body, cookie = '', headers = {}) => request(path, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', cookie, ...headers }, body: new URLSearchParams(body) });
const cookieOf = (response) => response.headers.get('set-cookie').split(';')[0];
async function signIn() {
  const response = await post('/login', { email: 'qa@example.test', password: 'DemoOnly!234' });
  assert.equal(response.status, 303);
  assert.equal(response.headers.get('location'), '/dashboard');
  return cookieOf(response);
}
async function csrfFor(cookie) {
  const response = await request('/tasks', { headers: { cookie } });
  return (await response.text()).match(/name="csrf" value="([^"]+)"/)[1];
}
test('protected routes redirect before login; invalid login is rejected', async () => {
  for (const path of ['/', '/dashboard', '/employees', '/projects', '/tasks', '/reports']) {
    const response = await request(path);
    assert.equal(response.status, 303);
    assert.equal(response.headers.get('location'), '/login');
  }
  assert.equal((await post('/login', { email: 'qa@example.test', password: 'wrong' })).status, 401);
  const login = await request('/login');
  const html = await login.text();
  assert.match(html, /id="login-form"/);
  assert.doesNotMatch(html, /<script/);
  assert.match(login.headers.get('content-security-policy'), /form-action 'self'/);
  assert.equal(login.headers.get('referrer-policy'), 'same-origin');
});
test('native login grants access to deterministic directory, project and report pages', async () => {
  const cookie = await signIn();
  for (const [path, marker] of [['/dashboard', 'dashboard-heading'], ['/employees', 'employees-table'], ['/projects', 'projects-table'], ['/tasks', 'tasks-table'], ['/reports', 'summary-table']]) {
    const response = await request(path, { headers: { cookie } });
    assert.equal(response.status, 200);
    assert.match(await response.text(), new RegExp(`id="${marker}"`));
    assert.equal(response.headers.get('cache-control'), 'no-store');
  }
  const filtered = await request('/employees?department=Engineering', { headers: { cookie } });
  const html = await filtered.text();
  assert.match(html, /2 employees/);
  assert.match(html, /Avery Morgan/);
  assert.doesNotMatch(html, /Jordan Lee/);
  assert.equal((await request('/employees?department=Unknown', { headers: { cookie } })).status, 400);
});
test('task writes require CSRF and isolate changes between signed sessions; reset preserves reference tasks', async () => {
  const cookie = await signIn(), token = await csrfFor(cookie);
  const body = { title: '<b>Session review</b>', project: 'Customer portal', priority: 'High' };
  assert.equal((await post('/tasks', body, cookie)).status, 403);
  assert.equal((await post('/tasks', { ...body, csrf: token, project: 'Unknown' }, cookie)).status, 422);
  const response = await post('/tasks', { ...body, csrf: token }, cookie);
  assert.equal(response.status, 303);
  const changed = cookieOf(response);
  const changedHtml = await (await request('/tasks', { headers: { cookie: changed } })).text();
  assert.match(changedHtml, /&lt;b&gt;Session review&lt;\/b&gt;/);
  assert.doesNotMatch(changedHtml, /<b>Session review<\/b>/);
  const separate = await signIn();
  const separateHtml = await (await request('/tasks', { headers: { cookie: separate } })).text();
  assert.doesNotMatch(separateHtml, /Session review/);
  const reset = await post('/reset', { csrf: token }, changed);
  const resetHtml = await (await request('/tasks', { headers: { cookie: cookieOf(reset) } })).text();
  assert.doesNotMatch(resetHtml, /Session review/);
  assert.match(resetHtml, /TSK-301/);
  assert.match(resetHtml, /TSK-302/);
});
test('tampering, foreign origins, wrong methods and unsupported request bodies fail safely', async () => {
  const cookie = await signIn();
  const tampered = cookie.slice(0, -1) + (cookie.endsWith('a') ? 'b' : 'a');
  assert.equal((await request('/dashboard', { headers: { cookie: tampered } })).status, 303);
  assert.equal((await post('/login', { email: 'qa@example.test', password: 'DemoOnly!234' }, '', { origin: 'https://other.example' })).status, 403);
  const sameOrigin = await post('/login', { email: 'qa@example.test', password: 'DemoOnly!234' }, '', { origin });
  assert.equal(sameOrigin.status, 303);
  assert.equal((await request('/tasks', { method: 'DELETE', headers: { cookie } })).status, 405);
  assert.equal((await request('/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' })).status, 415);
  assert.equal((await post('/login', { email: 'x'.repeat(9000) })).status, 413);
});
test('task count is bounded; logout clears access', async () => {
  let cookie = await signIn();
  const csrf = await csrfFor(cookie);
  for (let i = 0; i < 8; i++) {
    const response = await post('/tasks', { csrf, title: `Task ${i}`, project: 'Customer portal', priority: 'Low' }, cookie);
    assert.equal(response.status, 303);
    cookie = cookieOf(response);
  }
  assert.equal((await post('/tasks', { csrf, title: 'Overflow', project: 'Customer portal', priority: 'Low' }, cookie)).status, 422);
  const logout = await post('/logout', { csrf }, cookie);
  assert.equal(logout.status, 303);
  assert.match(logout.headers.get('set-cookie'), /Max-Age=0/);
});
test('Vercel deployments fail closed without a strong session secret', async () => {
  const old = process.env.SESSION_SECRET;
  process.env.VERCEL = '1';
  process.env.SESSION_SECRET = '';
  try { assert.equal((await request('/login')).status, 503); }
  finally { delete process.env.VERCEL; process.env.SESSION_SECRET = old; }
});
