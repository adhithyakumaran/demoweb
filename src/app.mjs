import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

const localSecret = randomBytes(32).toString('hex');
const cookieName = 'demo_session';
const lifetime = 2 * 60 * 60;
const employees = [
  ['EMP-101', 'Avery Morgan', 'Engineering', 'QA Engineer', 'Active'],
  ['EMP-102', 'Jordan Lee', 'Operations', 'Operations Lead', 'Active'],
  ['EMP-103', 'Casey Patel', 'Engineering', 'Developer', 'On leave'],
  ['EMP-104', 'Riley Brooks', 'Design', 'Product Designer', 'Active'],
];
const projects = [
  ['PRJ-201', 'Customer portal', 'Avery Morgan', 'In progress', '2027-03-15'],
  ['PRJ-202', 'Reporting refresh', 'Jordan Lee', 'Planned', '2027-04-01'],
  ['PRJ-203', 'Accessibility review', 'Riley Brooks', 'Complete', '2026-12-10'],
];
const initialTasks = [
  { id: 'TSK-301', title: 'Review login accessibility', project: 'Customer portal', priority: 'High', status: 'Open' },
  { id: 'TSK-302', title: 'Check report headings', project: 'Reporting refresh', priority: 'Medium', status: 'Done' },
];
const escape = (value) => String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const equal = (a, b) => {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
};
const secret = () => process.env.SESSION_SECRET || localSecret;
const sign = (value) => createHmac('sha256', secret()).update(value).digest('base64url');
function seal(session) {
  const data = Buffer.from(JSON.stringify(session)).toString('base64url');
  return `${data}.${sign(data)}`;
}
function readSession(req) {
  const raw = (req.headers.cookie || '').split(';').map((v) => v.trim()).find((v) => v.startsWith(cookieName + '='))?.slice(cookieName.length + 1);
  if (!raw || raw.length > 3900) return null;
  const [data, signature, extra] = raw.split('.');
  if (!data || !signature || extra || !equal(sign(data), signature)) return null;
  try {
    const value = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
    return value.exp > Date.now() && typeof value.csrf === 'string' && Array.isArray(value.tasks) && value.tasks.length <= 8 ? value : null;
  } catch { return null; }
}
function setSession(req, res, session) {
  const secure = process.env.VERCEL || req.socket?.encrypted;
  res.setHeader('Set-Cookie', `${cookieName}=${session ? seal(session) : ''}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${session ? lifetime : 0}${secure ? '; Secure' : ''}`);
}
function send(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.end(body);
}
function redirect(res, path) {
  res.statusCode = 303;
  res.setHeader('Location', path);
  res.end();
}
const style = `
:root{font-family:Inter,ui-sans-serif,system-ui,sans-serif;color:#152338;background:#f4f7fb;font-synthesis:none}*{box-sizing:border-box}body{margin:0}a{color:#2857c5}header{background:#102438;color:white;padding:20px 5%;display:flex;align-items:center;justify-content:space-between;gap:24px;flex-wrap:wrap}.brand{font-size:22px;font-weight:750;letter-spacing:-.6px;color:white;text-decoration:none}.brand span{color:#69dfc5}nav{display:flex;gap:8px;flex-wrap:wrap}nav a{color:#cbd7e7;padding:9px 13px;border-radius:8px;text-decoration:none;font-size:14px}nav a[aria-current=page],nav a:hover{background:#254159;color:white}.user{font-size:13px;color:#cbd7e7}main{max-width:1150px;margin:42px auto;padding:0 24px}h1{font-size:32px;letter-spacing:-1px;margin:10px 0}h2{font-size:19px}p{line-height:1.65;color:#536579}.eyebrow{font-size:12px;font-weight:750;text-transform:uppercase;letter-spacing:2px;color:#387a71}.lead{max-width:700px}.card{background:white;border:1px solid #dce4ed;border-radius:14px;padding:24px;margin:20px 0;box-shadow:0 4px 16px #132a4205}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:18px}.grid .card{margin:0}.metric{font-size:34px;font-weight:750;color:#173c52}.muted{font-size:13px;color:#64748b}.pill{display:inline-block;padding:4px 9px;border-radius:20px;background:#e6f5ee;color:#246248;font-size:12px;font-weight:650}.table-scroll{overflow-x:auto}table{width:100%;border-collapse:collapse;text-align:left;font-size:14px}th,td{padding:15px 12px;border-bottom:1px solid #e8edf3}th{background:#f7f9fc;color:#536579;font-size:12px;text-transform:uppercase;letter-spacing:.6px}caption{text-align:left;padding:0 0 16px;font-weight:650;font-size:17px}label{font-size:14px;font-weight:650;display:block;margin-bottom:7px}input,select{font:inherit;border:1px solid #bdcbd9;border-radius:8px;padding:11px 12px;width:100%;background:white;color:#152338}input:focus,select:focus{outline:3px solid #b9d4ff;outline-offset:1px}.field{margin-bottom:18px}button,.button{background:#216c61;color:white;border:0;border-radius:8px;padding:12px 18px;font:inherit;font-weight:650;cursor:pointer;text-decoration:none;display:inline-block}button:hover,.button:hover{background:#17554d}.secondary{background:#e8eef5;color:#244056}.toolbar{display:flex;align-items:end;gap:16px;flex-wrap:wrap}.toolbar .field{margin:0;min-width:180px;flex:1}.notice{padding:14px 18px;border-radius:9px;background:#e6f5ee;color:#215841;margin:16px 0}.error{background:#fff0ee;color:#8c302c}.login{max-width:440px;margin:55px auto}.login .brand{color:#173c52}.login footer{text-align:center}.row{display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap}footer{margin:36px 0 20px;font-size:12px;color:#66788c}.small-button{padding:7px 10px;font-size:12px}form{margin:0}.empty{padding:28px;text-align:center}code{background:#eaf0f7;padding:2px 5px;border-radius:4px}a:focus-visible,button:focus-visible{outline:3px solid #78abff;outline-offset:3px}@media(max-width:650px){header{padding:18px 20px}main{margin-top:26px;padding:0 16px}h1{font-size:27px}.card{padding:18px}.user{display:none}th,td{padding:12px 9px}}
`;
function page(title, content, session = null, path = '') {
  const links = [['/dashboard', 'Overview'], ['/employees', 'Employees'], ['/projects', 'Projects'], ['/tasks', 'Tasks'], ['/reports', 'Reports']];
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><link rel="icon" href="data:,"><title>${escape(title)} · Northstar Demo</title><style>${style}</style></head><body>${session ? `<header><a class="brand" href="/dashboard">northstar<span> / demo</span></a><nav aria-label="Main navigation">${links.map(([url, label]) => `<a href="${url}"${path === url ? ' aria-current="page"' : ''}>${label}</a>`).join('')}</nav><div class="user">QA Demo · Sandbox</div><form method="post" action="/logout">${csrf(session)}<button class="small-button secondary" id="logout-button">Sign out</button></form></header>` : ''}<main>${content}<footer>Northstar Workspace · Fictional demo data only · Session changes expire after two hours. No external integrations.</footer></main></body></html>`;
}
const csrf = (session) => `<input type="hidden" name="csrf" value="${escape(session.csrf)}">`;
const notice = (message, error = false) => message ? `<div role="${error ? 'alert' : 'status'}" class="notice${error ? ' error' : ''}">${escape(message)}</div>` : '';
function login(message = '') {
  return page('Sign in', `<section class="login"><a class="brand" href="/login">northstar<span> / demo</span></a><div class="card"><div class="eyebrow">Test automation workspace</div><h1>Welcome back.</h1><p>Sign in to explore your team's projects, people, and work.</p>${notice(message, true)}<form method="post" action="/login" id="login-form"><div class="field"><label for="email">Email address</label><input id="email" name="email" type="email" autocomplete="username" required maxlength="120"></div><div class="field"><label for="password">Password</label><input id="password" name="password" type="password" autocomplete="current-password" required maxlength="120"></div><button id="login-button" type="submit">Sign in</button></form></div><p class="muted">Authorized testing sandbox. Use the demo account supplied by the owner. Never enter real personal or customer data.</p></section>`);
}
function table(id, caption, headers, rows) {
  return `<div class="table-scroll"><table id="${id}"><caption>${escape(caption)}</caption><thead><tr>${headers.map((h) => `<th scope="col">${escape(h)}</th>`).join('')}</tr></thead><tbody>${rows.length ? rows.map((row) => `<tr>${row.map((cell) => `<td>${escape(cell)}</td>`).join('')}</tr>`).join('') : `<tr><td class="empty" colspan="${headers.length}">No matching records.</td></tr>`}</tbody></table></div>`;
}
async function formBody(req) {
  // Vercel may parse form bodies before invoking a Node handler.
  if (req.body !== undefined) {
    const body = typeof req.body === 'string' || Buffer.isBuffer(req.body) ? String(req.body) : new URLSearchParams(req.body).toString();
    if (Buffer.byteLength(body) > 8192) throw new Error('body-limit');
    return new URLSearchParams(body);
  }
  let body = '';
  for await (const chunk of req) {
    body += chunk.toString();
    if (Buffer.byteLength(body) > 8192) throw new Error('body-limit');
  }
  return new URLSearchParams(body);
}
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'same-origin');
  res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; img-src data:; form-action 'self'; frame-ancestors 'none'; base-uri 'none'");
  if (process.env.VERCEL && (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32)) return send(res, 503, page('Configuration required', '<h1>Configuration required</h1><p>Set SESSION_SECRET to at least 32 random characters in Vercel and redeploy.</p>'));
  const url = new URL(req.url, 'http://demo.local');
  const path = url.pathname;
  if (!['GET', 'POST', 'HEAD'].includes(req.method)) {
    res.setHeader('Allow', 'GET, HEAD, POST');
    return send(res, 405, page('Method not allowed', '<h1>Method not allowed</h1>'));
  }
  if (path === '/') return redirect(res, readSession(req) ? '/dashboard' : '/login');
  if (path === '/login' && req.method !== 'POST') return send(res, 200, login());
  let form;
  if (req.method === 'POST') {
    if (!String(req.headers['content-type'] || '').startsWith('application/x-www-form-urlencoded')) return send(res, 415, page('Unsupported form', '<h1>Use a standard HTML form</h1>'));
    // Reject cross-origin form submissions, including login CSRF. Missing Origin
    // is permitted for ordinary native clients; subsequent writes also need CSRF.
    const host = process.env.VERCEL ? req.headers['x-forwarded-host'] || req.headers.host : req.headers.host;
    if (req.headers.origin) {
      try { if (new URL(req.headers.origin).host !== host) throw new Error(); }
      catch { return send(res, 403, page('Request rejected', '<h1>Request origin rejected</h1>')); }
    }
    try { form = await formBody(req); }
    catch { return send(res, 413, page('Form too large', '<h1>Form too large</h1>')); }
  }
  if (path === '/login' && req.method === 'POST') {
    const email = process.env.DEMO_EMAIL || 'qa@example.test';
    const password = process.env.DEMO_PASSWORD || 'DemoOnly!234';
    if (!equal(form.get('email') || '', email) || !equal(form.get('password') || '', password)) return send(res, 401, login('Email or password is incorrect.'));
    setSession(req, res, { exp: Date.now() + lifetime * 1000, csrf: randomBytes(24).toString('hex'), tasks: [] });
    return redirect(res, '/dashboard');
  }
  const session = readSession(req);
  if (!session) return redirect(res, '/login');
  if (req.method === 'POST' && !equal(form.get('csrf') || '', session.csrf)) return send(res, 403, page('Request rejected', '<h1>Session verification failed</h1><p>Reload the page and try again.</p>', session));
  if (path === '/logout' && req.method === 'POST') { setSession(req, res, null); return redirect(res, '/login'); }
  const tasks = [...initialTasks, ...session.tasks];
  let content;
  if (path === '/dashboard' && req.method !== 'POST') {
    content = `<div class="eyebrow">Team workspace</div><h1 id="dashboard-heading">Good to see you, QA Demo.</h1><p class="lead">Your workspace at a glance. Explore predictable workflows with realistic, fictional data.</p><section class="grid" aria-label="Workspace metrics">${[['Employees', employees.length], ['Projects', projects.length], ['Open tasks', tasks.filter((t) => t.status === 'Open').length]].map(([label, count]) => `<article class="card"><div class="muted">${label}</div><div class="metric">${count}</div><span class="pill">Demo data</span></article>`).join('')}</section><section class="card"><h2>Start exploring</h2><p>Find a teammate, review a project, or create a session-only task.</p><div class="toolbar"><a class="button" href="/employees" id="view-employees">View employees</a><a class="button secondary" href="/tasks">Manage tasks</a></div></section><section class="card"><h2>Workspace rules</h2><p>Employees and projects are read-only reference data. Tasks created here are private to this browser session. No email, payment, file upload, or third-party network action is performed.</p></section>`;
  } else if (path === '/employees' && req.method !== 'POST') {
    const department = url.searchParams.get('department') || '';
    const allowed = ['', 'Engineering', 'Operations', 'Design'];
    if (!allowed.includes(department)) return send(res, 400, page('Invalid filter', '<h1>Unknown department</h1>', session));
    const rows = employees.filter((e) => !department || e[2] === department);
    content = `<div class="eyebrow">People directory</div><h1 id="employees-heading">Employees</h1><p>Four fictional teammates across three departments.</p><section class="card"><form method="get" action="/employees" class="toolbar"><div class="field"><label for="department">Department</label><select id="department" name="department">${allowed.map((d) => `<option value="${d}"${department === d ? ' selected' : ''}>${d || 'All departments'}</option>`).join('')}</select></div><button id="filter-employees">Apply filter</button><a href="/employees">Clear filter</a></form></section><section class="card" id="employees-panel">${table('employees-table', `${rows.length} employees`, ['Employee ID', 'Name', 'Department', 'Role', 'Status'], rows)}</section>`;
  } else if (path === '/projects' && req.method !== 'POST') {
    content = `<div class="eyebrow">Delivery portfolio</div><h1 id="projects-heading">Projects</h1><p>Stable reference projects for discovery and assertions.</p><section class="card">${table('projects-table', 'Project directory', ['Project ID', 'Name', 'Owner', 'Status', 'Due date'], projects)}</section>`;
  } else if (path === '/tasks' && req.method === 'POST') {
    const title = (form.get('title') || '').trim(), project = form.get('project'), priority = form.get('priority');
    if (!title || title.length > 80 || !projects.some((p) => p[1] === project) || !['Low', 'Medium', 'High'].includes(priority) || session.tasks.length >= 8) return send(res, 422, page('Invalid task', '<h1>Task not created</h1><p>Use a title of 1–80 characters, a listed project and a listed priority. At most eight tasks can be created per session.</p><a href="/tasks">Back to tasks</a>', session, path));
    session.tasks.push({ id: `TSK-${401 + session.tasks.length}`, title, project, priority, status: 'Open' });
    setSession(req, res, session);
    return redirect(res, '/tasks');
  } else if (path === '/tasks' && req.method !== 'POST') {
    content = `<div class="eyebrow">Work queue</div><h1 id="tasks-heading">Tasks</h1><p>Create up to eight tasks per browser session. No shared records are changed.</p>${session.tasks.length ? notice(`${session.tasks.length} session task${session.tasks.length === 1 ? '' : 's'} saved.`) : ''}<section class="card">${table('tasks-table', 'Current tasks', ['Task ID', 'Title', 'Project', 'Priority', 'Status'], tasks.map((t) => [t.id, t.title, t.project, t.priority, t.status]))}</section><section class="card"><h2>Create task</h2><form id="create-task-form" method="post" action="/tasks">${csrf(session)}<div class="field"><label for="task-title">Title</label><input id="task-title" name="title" required maxlength="80" placeholder="Review employee directory"></div><div class="grid"><div class="field"><label for="task-project">Project</label><select id="task-project" name="project">${projects.map((p) => `<option>${escape(p[1])}</option>`).join('')}</select></div><div class="field"><label for="task-priority">Priority</label><select id="task-priority" name="priority"><option>Low</option><option selected>Medium</option><option>High</option></select></div></div><button id="create-task-button">Create task</button></form></section><section class="card"><h2>Reset session tasks</h2><p>Remove only tasks created during this session. The two reference tasks remain.</p><form method="post" action="/reset">${csrf(session)}<button id="reset-tasks" class="secondary">Reset my tasks</button></form></section>`;
  } else if (path === '/reset' && req.method === 'POST') {
    session.tasks = [];
    setSession(req, res, session);
    return redirect(res, '/tasks');
  } else if (path === '/reports' && req.method !== 'POST') {
    content = `<div class="eyebrow">Workspace insights</div><h1 id="reports-heading">Reports</h1><p>Deterministic summaries of demo application data. These are not TestBuddy test-execution results.</p><section class="card">${table('summary-table', 'Workspace summary', ['Metric', 'Value'], [['Employees', employees.length], ['Projects', projects.length], ['Reference tasks', initialTasks.length], ['Session tasks', session.tasks.length], ['Open tasks', tasks.filter((t) => t.status === 'Open').length]])}</section><section class="card"><h2>Report provenance</h2><p id="report-provenance">Source: fixed fictional reference data plus this browser's signed session. No tests were executed to produce this page.</p></section>`;
  } else return send(res, 404, page('Not found', '<h1>Page not found</h1><a href="/dashboard">Return to overview</a>', session));
  return send(res, 200, page(path.slice(1), content, session, path));
}
