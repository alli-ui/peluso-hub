// Peluso Group Dashboard: the hub's side.
//
// The Apps Script ("Peluso Job Map" project) still reads WorkGuru every 15 minutes.
// After each refresh it POSTs the finished data to /api/dash/ingest, signed in with a
// Cloudflare Access service token. Everything people see and click is served from here.
//
// Storage: the Workers KV namespace bound as HUB (Pages → Settings → Bindings, Production only).
//   dash:jobs      jobs with no dollar figures (a JSON string, sent as-is so nothing is re-parsed)
//   dash:meta      refreshed time, start date, day limits, requests, staff names, ticks from the old sheet
//   dash:marks     ticks made in the hub: { "<job key>|<category>": { a, r, by, at } }
//   dash:log       every tick, newest last (kept to the last 5000)
//   dash:feedback  Feedback button messages (kept to the last 500)
//   dash:settings  Settings tab (Alli and DP): who can open it, Flags, View as, Management, departments

const MAX_LOG = 5000, MAX_FEEDBACK = 500;
// Always allowed to open Settings and use View as, whatever the Settings say (so nobody gets locked out).
const ADMINS = ['alli@pelusogroup.com.au', 'dante@pelusogroup.com.au'];
// Starting Settings. Once saved in the Settings tab, the saved copy is used instead.
// Each entry is a work email, a full name as it is in WorkGuru, or a first name on its own.
const DEFAULTS = {
  access: [],   // empty = every staff member with a work Google account
  flags: ['Joanne Rodwell', 'Steven Micallef', 'dante@pelusogroup.com.au', 'alli@pelusogroup.com.au', 'smicallef@mastermenders.com'],
  management: ['alli@pelusogroup.com.au', 'dante@pelusogroup.com.au', 'smicallef@mastermenders.com', 'Steven Micallef', 'Steven Peluso', 'Alex', 'Sam'],
  depts: {}     // { "WorkGuru name": "Insurance" } overrides the Teams tab of the dashboard sheet
};
function onList(list, email, name) {
  email = String(email || '').toLowerCase(); name = String(name || '').toLowerCase().replace(/\s+/g, ' ').trim();
  return (list || []).some(x => {
    x = String(x || '').toLowerCase().replace(/\s+/g, ' ').trim();
    if (!x) return false;
    if (x === email || x === name) return true;
    return x.indexOf(' ') === -1 && x.indexOf('@') === -1 && name.split(' ')[0] === x;   // first name only
  });
}
async function getSettings(env) {
  const saved = JSON.parse((await env.HUB.get('dash:settings')) || 'null');
  return Object.assign({}, DEFAULTS, saved || {});
}
function isAdmin(email) { return ADMINS.indexOf(String(email).toLowerCase()) !== -1; }

export async function onRequestPost(ctx) {
  const { request, env, params } = ctx;
  if (!env.HUB) return json({ error: 'The dashboard storage is not connected yet.' }, 503);
  const who = await identify(request, env);
  try {
    if (params.fn === 'ingest') {
      if (!who.service) return json({ error: 'Not allowed.' }, 403);
      return await ingest(request, env);
    }
    if (!who.email) return json({ error: 'Please sign in with your work Google account.' }, 401);
    if (!allowed(who.email)) return json({ error: 'Only Peluso Group staff can open this.' }, 403);
    if (params.fn === 'employeeDirectory') {
      const employees = await env.HUB.get('contacts:employees', 'json');
      return Array.isArray(employees)
        ? json({ employees })
        : json({ error: 'The employee directory is unavailable. Open the company phone listing for now.' }, 503);
    }
    const settings = await getSettings(env);
    const meta0 = JSON.parse((await env.HUB.get('dash:meta')) || '{}');
    const myName = (meta0.names || {})[who.email] || nameFromEmail(who.email);
    if (settings.access.length && !isAdmin(who.email) && !onList(settings.access, who.email, myName))
      return json({ error: 'You don\'t have access to the dashboard yet. Ask Alli or Dante.' }, 403);
    const args = await request.json().catch(() => []);
    const arg = Array.isArray(args) ? args[0] : args;
    switch (params.fn) {
      case 'getClaimsData':
      case 'claimsRefreshNow': return await data(env, who.email, settings);
      case 'claimsMark': return await mark(env, who.email, arg || {}, settings);
      case 'saveSettings': return await saveSettings(env, who.email, arg || {});
      case 'viewAsStaff': {
        if (!isAdmin(who.email)) return json({ error: 'Not allowed.' }, 403);
        const names = meta0.names || {};
        return json({ staff: Object.keys(names).filter(allowed).map(email => ({ email, name: names[email] }))
          .sort((a, b) => a.name.localeCompare(b.name)) });
      }
      case 'mySummary':
      case 'teamUpdates': {
        const target = String(arg?.viewAs || '').toLowerCase();
        if (target && (!isAdmin(who.email) || !allowed(target) || !Object.hasOwn(meta0.names || {}, target)))
          return json({ error: 'This staff preview is unavailable.' }, 403);
        if (target && arg.action) return json({ error: 'Staff preview is read-only.' }, 403);
        if (params.fn === 'mySummary') return await mySummary(env, target || who.email, settings.depts || {});
        return await teamUpdates(env, who.email, arg || {}, Boolean(target));
      }
      case 'companyUpdates': return await companyUpdates(env, who.email, arg || {});
      case 'financeSnapshot': return await financeSnapshot(env, who.email, arg || {});
      case 'claimsFeedback': return await feedback(env, who.email, arg || {});
      default: return json({ error: 'Unknown request.' }, 404);
    }
  } catch (e) {
    return json({ error: String(e && e.message || e) }, 500);
  }
}

function allowed(email) { return /@(pelusogroup\.com\.au|mastermenders\.com|pelusobuildinggroup\.com)$/i.test(email); }

/** Page data, in the same shape the Apps Script page used, so the screens work unchanged. */
async function data(env, email, settings) {
  const [jobs, metaStr, marksStr] = await Promise.all([env.HUB.get('dash:jobs'), env.HUB.get('dash:meta'), env.HUB.get('dash:marks')]);
  const meta = metaStr ? JSON.parse(metaStr) : {};
  const marks = mergeMarks(meta.sheetMarks || {}, marksStr ? JSON.parse(marksStr) : {});
  const names = meta.names || {};
  const rest = {
    invoices: [], marks, requests: meta.requests || [],
    refreshedAt: meta.refreshedAt || 0, historyFrom: meta.historyFrom || '', lastError: meta.lastError || '',
    canSeeBilling: false, access: null, viewer: email, viewerName: names[email] || nameFromEmail(email),
    isLeader: onList(settings.flags, email, names[email]) || isAdmin(email),
    isManagement: onList(settings.management, email, names[email]) || isAdmin(email),
    depts: settings.depts || {},
    overdue: meta.overdue || 60, approaching: meta.approaching || 45
  };
  if (isAdmin(email)) rest.settings = settings;
  // jobs is already JSON text: splice it in rather than parsing ~1 MB on every page load.
  const body = '{"jobs":' + (jobs || '[]') + ',' + JSON.stringify(rest).slice(1);
  return new Response(body, { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
}

/** Done / Waiting on / Flag / Resolve / Undo, for one job's items at once. The name comes from the sign-in, so nobody can tick as someone else. */
async function mark(env, email, m, settings) {
  const action = { fixed: 1, waiting: 1, undo: 1, done: 1, flag: 1, resolved: 1 }[m.action] ? m.action : '';
  const items = (Array.isArray(m.items) ? m.items : [m]).filter(x => x && x.key).slice(0, 60);
  if (!action || !items.length) throw new Error('Something went wrong with that button. Please refresh the page and try again.');
  const meta = JSON.parse((await env.HUB.get('dash:meta')) || '{}');
  const by = (meta.names || {})[email] || nameFromEmail(email);
  if (action === 'resolved' && !onList(settings.flags, email, by) && !isAdmin(email)) throw new Error('Only the team leaders can resolve flags.');
  const reason = action === 'waiting' ? String(m.reason || '').slice(0, 60) : (action === 'flag' || action === 'resolved') ? String(m.reason || '').slice(0, 300) : '';
  if (action === 'flag' && !reason) throw new Error('Please add a short note so the team leader knows what it\'s about.');
  const [marksStr, logStr] = await Promise.all([env.HUB.get('dash:marks'), env.HUB.get('dash:log')]);
  const marks = JSON.parse(marksStr || '{}'), log = JSON.parse(logStr || '[]');
  const at = Date.now();
  items.forEach(it => {
    const key = String(it.key).slice(0, 300);
    marks[key] = { a: action, r: reason, by, at };   // an "undo" is kept too, so it also overrides a tick from the old sheet
    log.push({ at, key, no: String(it.no || '').slice(0, 60), name: String(it.name || '').slice(0, 200), cat: String(it.cat || ''), a: action, r: reason, by, email });
  });
  await Promise.all([env.HUB.put('dash:marks', JSON.stringify(marks)), env.HUB.put('dash:log', JSON.stringify(log.slice(-MAX_LOG)))]);
  return json({ marks: mergeMarks(meta.sheetMarks || {}, marks), requests: meta.requests || [] });
}

/** "You have X jobs to look at" for the department pages. Same rules as the dashboard's To do list. */
const STAFF_CATS = ['status', 'open60', 'dates', 'details'];
async function mySummary(env, email, departments) {
  const [jobsStr, metaStr, marksStr] = await Promise.all([env.HUB.get('dash:jobs'), env.HUB.get('dash:meta'), env.HUB.get('dash:marks')]);
  const meta = metaStr ? JSON.parse(metaStr) : {};
  const marks = mergeMarks(meta.sheetMarks || {}, marksStr ? JSON.parse(marksStr) : {});
  const norm = x => String(x || '').toLowerCase().replace(/\s+/g, ' ').trim();
  const name = (meta.names || {})[email] || nameFromEmail(email);
  const me = norm(name);
  let team = Object.entries(departments).find(([manager]) => norm(manager) === me)?.[1];
  const now = Date.now(), cats = {};
  const jobs = new Set();
  JSON.parse(jobsStr || '[]').forEach(j => {
    if (!me || norm(j.manager) !== me) return;
    if (!team && j.team) team = j.team;
    if (!j.open) return;
    const live = (j.issues || []).filter(i => {
      if (i.r || !STAFF_CATS.includes(i.c)) return false;
      const m = marks[j.key + '|' + i.c];
      if (!m) return true;
      if (m.a === 'done') return false;
      if (m.a === 'fixed' && now - m.at < 6 * 36e5) return false;
      if (m.a === 'waiting' && now - m.at < 7 * 864e5) return false;
      return true;
    });
    if (!live.length) return;
    jobs.add(j.key || j.no);
    live.forEach(i => { cats[i.c] = (cats[i.c] || 0) + 1; });
  });
  return json({ name, team: ['Insurance', 'Construction'].includes(team) ? team : '', jobs: jobs.size, cats, refreshedAt: meta.refreshedAt || 0 });
}

/** Team updates on the department pages. Anyone signed in can read; the editors below can add and remove. */
const UPDATE_EDITORS = {
  Insurance: ['lakisha@mastermenders.com', 'smicallef@mastermenders.com'],   // Insurance Assistant, Building & Insurance Manager
  Construction: ['vince@mastermenders.com']                                  // Construction Manager
};
async function teamUpdates(env, email, a, preview) {
  const team = a.team === 'Construction' ? 'Construction' : 'Insurance';
  const key = 'hub:updates:' + team;
  let list = JSON.parse((await env.HUB.get(key)) || '[]');
  const canEdit = !preview && (isAdmin(email) || (UPDATE_EDITORS[team] || []).includes(String(email).toLowerCase()));
  if (a.action === 'add' || a.action === 'remove') {
    if (!canEdit) throw new Error('Only the ' + team + ' update editors can change these.');
    if (a.action === 'add') {
      const title = String(a.title || '').trim().slice(0, 120), text = String(a.text || '').trim().slice(0, 1000);
      if (!title) throw new Error('Add a short title.');
      const link = /^https:\/\//.test(String(a.link || '')) ? String(a.link).slice(0, 500) : '';
      const meta = JSON.parse((await env.HUB.get('dash:meta')) || '{}');
      list.unshift({ id: Date.now().toString(36), at: Date.now(), title, text, link, linkText: String(a.linkText || '').slice(0, 40),
        by: (meta.names || {})[email] || nameFromEmail(email) });
      list = list.slice(0, 30);
    } else list = list.filter(u => u.id !== a.id);
    await env.HUB.put(key, JSON.stringify(list));
  }
  return json({ team, canEdit, updates: list });
}

/** Company updates on the home page and the Updates page. Everyone reads; these people can add and remove. */
const COMPANY_EDITORS = ['alli@pelusogroup.com.au', 'dante@pelusogroup.com.au', 'steven@pelusogroup.com.au', 'lakisha@mastermenders.com',
  'samantha@pelusogroup.com.au', 'alex@pelusogroup.com.au'];
// Shown until the first update is added in the hub (then the saved list takes over).
const COMPANY_SEED = [
  { id: 'seed-guide', date: '2026-12-07', time: '', place: 'On the hub', team: 'All staff', title: 'New: the WorkGuru Guide',
    text: 'Job numbers, what each status means and what to do next, for the Insurance and Construction teams. Pick your department at the top. Also new: How a Job Moves in the Org chart.', link: 'guide.html', linkText: 'Open the guide' },
  { id: 'seed-party', date: '2026-12-12', time: '6:30 pm to midnight', place: 'Studio Amaro (Basement Room), 168 Chapel St, Windsor', team: 'All staff', title: 'Christmas party',
    text: 'Changed your plans or dietary needs? Let Lakisha know.', link: '', linkText: '' },
  { id: 'seed-leave', date: '2026-12-16', time: '', place: 'Employment Hero', team: 'All staff', title: 'Apply for your Christmas shutdown leave',
    text: 'Full-time: apply in Employment Hero by Wed 16 Dec. Taking the full break? Enter Fri 25 Dec to Fri 8 Jan as one request. Casuals: mark the days you\'re unavailable. Not enough leave? Talk to Alex first.',
    link: 'https://secure.employmenthero.com', linkText: 'Apply in Employment Hero' },
  { id: 'seed-shutdown', date: '2026-12-24', time: 'From 1:00 pm', place: 'Office closed until Mon 11 Jan', team: 'All staff', title: 'Christmas shutdown',
    text: 'Office closes at 1:00 pm Thursday 24 December and reopens Monday 11 January. Pay day stays the same: paid Tuesday 29 December.', link: '', linkText: '' }
];
async function companyUpdates(env, email, a) {
  const key = 'hub:updates:Company';
  const saved = await env.HUB.get(key);
  let list = saved ? JSON.parse(saved) : COMPANY_SEED.slice();
  const canEdit = !a.viewAs && COMPANY_EDITORS.includes(String(email).toLowerCase());
  if (a.action === 'add' || a.action === 'remove' || a.action === 'edit') {
    if (!canEdit) throw new Error('Only the people who post company updates can change these.');
    if (a.action === 'add' || a.action === 'edit') {
      const title = String(a.title || '').trim().slice(0, 120);
      const date = /^\d{4}-\d{2}-\d{2}$/.test(String(a.date || '')) ? a.date : '';
      if (!title || !date) throw new Error('Add a title and a date.');
      const link = /^(https:\/\/|[a-z0-9-]+\.html)/i.test(String(a.link || '')) ? String(a.link).slice(0, 500) : '';
      const meta = JSON.parse((await env.HUB.get('dash:meta')) || '{}');
      const old = a.action === 'edit' ? list.find(u => u.id === a.id) : null;
      if (a.action === 'edit' && !old) throw new Error('That update has been removed.');
      if (old) list = list.filter(u => u.id !== a.id);
      list.push({ id: old ? old.id : Date.now().toString(36), date, time: String(a.time || '').slice(0, 60), place: String(a.place || '').slice(0, 160),
        team: ['All staff', 'Insurance', 'Construction'].includes(a.team) ? a.team : 'All staff', title, text: String(a.text || '').trim().slice(0, 3000),
        link, linkText: String(a.linkText || '').slice(0, 40), by: (meta.names || {})[email] || nameFromEmail(email), at: Date.now() });
      list = list.sort((x, y) => x.date.localeCompare(y.date)).slice(-120);
    } else list = list.filter(u => u.id !== a.id);
    await env.HUB.put(key, JSON.stringify(list));
  }
  return json({ canEdit, updates: list });
}

/** Management page: the financial snapshot. Managers can read it; the Finance Manager (plus Alli and DP) can update it. */
const MANAGERS = ['steven@pelusogroup.com.au', 'dante@pelusogroup.com.au', 'smicallef@mastermenders.com', 'samantha@pelusogroup.com.au',
  'alex@pelusogroup.com.au', 'vince@mastermenders.com', 'alli@pelusogroup.com.au'];
const FINANCE_EDITORS = ['alex@pelusogroup.com.au', 'alli@pelusogroup.com.au', 'dante@pelusogroup.com.au'];
async function financeSnapshot(env, email, a) {
  email = String(email).toLowerCase();
  if (!MANAGERS.includes(email)) return json({ error: 'Managers only.' }, 403);
  const key = 'hub:mgmt:finance';
  const store = JSON.parse((await env.HUB.get(key)) || '{"current":null,"history":[]}');
  const canEdit = FINANCE_EDITORS.includes(email);
  if (a.action === 'save') {
    if (!canEdit) throw new Error('Only the Finance Manager can update the snapshot.');
    const asAt = /^\d{4}-\d{2}-\d{2}$/.test(String(a.asAt || '')) ? a.asAt : '';
    const rows = (Array.isArray(a.rows) ? a.rows : []).map(r => ({
      label: String((r && r.label) || '').trim().slice(0, 80), value: String((r && r.value) || '').trim().slice(0, 40),
      note: String((r && r.note) || '').trim().slice(0, 200) })).filter(r => r.label && r.value).slice(0, 20);
    if (!asAt || !rows.length) throw new Error('Add the date and at least one number.');
    const meta = JSON.parse((await env.HUB.get('dash:meta')) || '{}');
    if (store.current) store.history = [store.current].concat(store.history || []).slice(0, 24);
    store.current = { asAt, rows, text: String(a.text || '').trim().slice(0, 2000), by: (meta.names || {})[email] || nameFromEmail(email), at: Date.now() };
    await env.HUB.put(key, JSON.stringify(store));
  }
  return json({ canEdit, current: store.current, history: (store.history || []).slice(0, 6) });
}

/** Settings tab: Alli and DP only. */
async function saveSettings(env, email, s) {
  if (!isAdmin(email)) throw new Error('Only Alli and Dante can change the settings.');
  const list = v => (Array.isArray(v) ? v : String(v || '').split(/[\n,]/)).map(x => String(x).trim()).filter(Boolean).slice(0, 200);
  const depts = {};
  Object.keys(s.depts || {}).slice(0, 300).forEach(k => { const v = String(s.depts[k] || '').trim(); if (v) depts[String(k).slice(0, 80)] = v.slice(0, 40); });
  const clean = { access: list(s.access), flags: list(s.flags), management: list(s.management), depts,
    savedBy: email, savedAt: Date.now() };
  await env.HUB.put('dash:settings', JSON.stringify(clean));
  return json({ settings: Object.assign({}, DEFAULTS, clean) });
}

async function feedback(env, email, f) {
  const message = String(f.message || '').trim();
  if (!message) throw new Error('Please type a message first.');
  const list = JSON.parse((await env.HUB.get('dash:feedback')) || '[]');
  list.push({ at: Date.now(), email, type: String(f.type || '').slice(0, 40), message: message.slice(0, 5000), where: String(f.where || '').slice(0, 300) });
  await env.HUB.put('dash:feedback', JSON.stringify(list.slice(-MAX_FEEDBACK)));
  return json(true);
}

/** From the Apps Script. Body: { jobs: [...], meta: {...} }. Also hands back ticks and feedback so the sheet keeps a copy. */
async function ingest(request, env) {
  const body = await request.json();
  if (!Array.isArray(body.jobs) || !body.meta) return json({ error: 'Bad data.' }, 400);
  const MONEY = ['invoiced', 'paid', 'outstanding', 'net', 'cost'];
  const jobs = body.jobs.map(j => { const c = Object.assign({}, j); MONEY.forEach(k => delete c[k]); return c; });
  await Promise.all([env.HUB.put('dash:jobs', JSON.stringify(jobs)), env.HUB.put('dash:meta', JSON.stringify(body.meta))]);
  const [log, fb] = await Promise.all([env.HUB.get('dash:log'), env.HUB.get('dash:feedback')]);
  return json({ ok: true, jobs: jobs.length, log: JSON.parse(log || '[]'), feedback: JSON.parse(fb || '[]') });
}

/** Newest wins between the old sheet's ticks and the hub's. Undone ones are dropped. */
function mergeMarks(a, b) {
  const out = Object.assign({}, a);
  Object.keys(b).forEach(k => { if (!out[k] || (b[k].at || 0) >= (out[k].at || 0)) out[k] = b[k]; });
  Object.keys(out).forEach(k => { if (out[k].a === 'undo') delete out[k]; });
  return out;
}

function nameFromEmail(e) { return String(e || '').split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, c => c.toUpperCase()); }

function json(v, status) { return new Response(JSON.stringify(v), { status: status || 200, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } }); }

/**
 * Who is asking, from Cloudflare Access's signed token. Checked against Access's public keys
 * when ACCESS_TEAM_DOMAIN and ACCESS_AUD are set (Pages → Settings → Variables).
 * A person has an email; the Apps Script's service token has a common_name instead.
 */
async function identify(request, env) {
  const token = request.headers.get('Cf-Access-Jwt-Assertion');
  if (!token) return {};
  let payload;
  try { payload = await verify(token, env); } catch (e) { return {}; }
  if (!payload) return {};
  if (payload.email) return { email: String(payload.email).toLowerCase() };
  if (payload.common_name && (!env.INGEST_CLIENT_ID || payload.common_name === env.INGEST_CLIENT_ID)) return { service: true };
  return {};
}

let CERTS = null, CERTS_AT = 0;
async function verify(token, env) {
  const [h, p, s] = token.split('.');
  const header = JSON.parse(b64text(h)), payload = JSON.parse(b64text(p));
  if (!env.ACCESS_TEAM_DOMAIN || !env.ACCESS_AUD) throw new Error('Access check is not set up.');
  const team = 'https://' + String(env.ACCESS_TEAM_DOMAIN).replace(/^https?:\/\//, '').replace(/\/$/, '');
  if (payload.iss !== team) throw new Error('Wrong issuer.');
  const auds = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
  if (auds.indexOf(env.ACCESS_AUD) === -1) throw new Error('Wrong audience.');
  if (payload.exp && payload.exp * 1000 < Date.now()) throw new Error('Expired.');
  if (!CERTS || Date.now() - CERTS_AT > 36e5) {
    CERTS = (await (await fetch(team + '/cdn-cgi/access/certs')).json()).keys || [];
    CERTS_AT = Date.now();
  }
  const jwk = CERTS.find(k => k.kid === header.kid);
  if (!jwk) throw new Error('Unknown key.');
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64bytes(s), new TextEncoder().encode(h + '.' + p));
  if (!ok) throw new Error('Bad signature.');
  return payload;
}
function b64bytes(x) { const s = atob(x.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((x.length + 3) % 4)); return Uint8Array.from(s, c => c.charCodeAt(0)); }
function b64text(x) { return new TextDecoder().decode(b64bytes(x)); }
