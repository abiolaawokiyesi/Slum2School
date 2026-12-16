/* ═══════════════════════════════════════════════════════════════════════════
   S2S Performance Tracker: daily tasks, weekly plan, monthly view, team dashboard
   Based on the Daily Goal and Performance Tracker workbook.
   Score = sum(weight x completion) / sum(weight). Q1 40, Q2 30, Q3 20, Q4 10. Target 80%.
   Cleared = score of 80% or more AND manager approval.
   ═══════════════════════════════════════════════════════════════════════════ */
const PF = window.S2S_PF = {};
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const lc = s => String(s == null ? '' : s).trim().toLowerCase();
const p2 = n => String(n).padStart(2, '0');
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const dkey = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
const today = () => dkey(new Date());
const U = k => { const a = k.split('-'); return Date.UTC(+a[0], +a[1] - 1, +a[2]); };
const K = ms => { const d = new Date(ms); return d.getUTCFullYear() + '-' + p2(d.getUTCMonth() + 1) + '-' + p2(d.getUTCDate()); };
const addDays = (k, n) => K(U(k) + n * 864e5);
const dow = k => (new Date(U(k)).getUTCDay() + 6) % 7;
const monday = k => addDays(k, -dow(k));
const nice = k => { if (!k) return '-'; const a = String(k).slice(0, 10).split('-'); return (+a[2]) + ' ' + MON[+a[1] - 1].slice(0, 3) + ' ' + a[0]; };
const shortD = k => { const a = k.split('-'); return (+a[2]) + ' ' + MON[+a[1] - 1].slice(0, 3); };
const dayName = k => ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][dow(k)];
const monthEnd = ym => { const a = ym.split('-'); return K(Date.UTC(+a[0], +a[1], 0)); };
const monthLabel = ym => MON[+ym.slice(5, 7) - 1] + ' ' + ym.slice(0, 4);
const slug = s => lc(s).replace(/[^a-z0-9]+/g, '.').replace(/^\.|\.$/g, '');
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const meEmail = () => (typeof CU !== 'undefined' && CU) ? lc(CU.email) : '';
const meName = () => (typeof CU !== 'undefined' && CU) ? ((CU.firstName || '') + ' ' + (CU.lastName || '')).trim() : '';
const tst = (m, i) => { try { toast(m, i || 'ti-check'); } catch (e) { } };
const bad = m => tst(m, 'ti-alert-circle');

/* ═════════════ store (IndexedDB, works offline) + optional cloud sync ═════════════ */
const COLS = ['staff', 'days', 'plans'];
const mem = {}; COLS.forEach(c => { mem[c] = new Map(); });
let idb = null, ready = false, ver = 0, pushTimer = null, syncing = false, lastErr = '';
const readyCbs = [];
const onReady = f => ready ? f() : readyCbs.push(f);
function openIDB() { return new Promise((res, rej) => { const r = indexedDB.open('s2s_perf', 1); r.onupgradeneeded = () => { r.result.createObjectStore('d', { keyPath: 'k' }); }; r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
async function loadAll() {
  try {
    idb = await openIDB();
    const all = await new Promise((res, rej) => { const q = idb.transaction('d').objectStore('d').getAll(); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
    all.forEach(r => { if (mem[r.c]) mem[r.c].set(r.id, r); });
  } catch (e) { idb = null; }
  ready = true; ver++; readyCbs.splice(0).forEach(f => { try { f(); } catch (e) { console.warn(e); } });
}
const idbW = rec => { if (idb) { try { idb.transaction('d', 'readwrite').objectStore('d').put(rec); } catch (e) { } } };
function put(col, id, doc) { const rec = { k: col + '|' + id, c: col, id: id, doc: doc, u: new Date().toISOString(), by: meEmail(), dirty: 1, del: 0 }; mem[col].set(id, rec); idbW(rec); ver++; sched(); return doc; }
function del(col, id) { const r = mem[col].get(id); if (!r) return; r.del = 1; r.dirty = 1; r.u = new Date().toISOString(); idbW(r); ver++; sched(); }
const get = (col, id) => { const r = mem[col].get(id); return r && !r.del ? r.doc : null; };
const list = col => { const o = []; mem[col].forEach(r => { if (!r.del) o.push(r.doc); }); return o; };
const cloud = () => { try { return !!(navigator.onLine !== false && typeof SB_READY !== 'undefined' && SB_READY && SB && CU); } catch (e) { return false; } };
function sched() { clearTimeout(pushTimer); pushTimer = setTimeout(sync, 3000); }
async function sync() {
  if (syncing || !cloud() || !ready) return; syncing = true; lastErr = '';
  try {
    const dirty = []; COLS.forEach(c => mem[c].forEach(r => { if (r.dirty && !r.rej) dirty.push(r); }));
    for (let i = 0; i < dirty.length; i += 150) {
      const part = dirty.slice(i, i + 150), snap = part.map(r => r.u);
      const q = await SB.from('perf_docs').upsert(part.map(r => ({ col: r.c, id: r.id, doc: r.doc, deleted: !!r.del, client_at: r.u, updated_by: r.by })), { onConflict: 'col,id' });
      if (q.error) {
        if (/does not exist/i.test(q.error.message || '')) { lastErr = 'Cloud table missing: run file 14.'; throw q.error; }
        for (let j = 0; j < part.length; j++) { const r = part[j], one = await SB.from('perf_docs').upsert([{ col: r.c, id: r.id, doc: r.doc, deleted: !!r.del, client_at: r.u, updated_by: r.by }], { onConflict: 'col,id' }); if (!one.error) { r.dirty = 0; idbW(r); } else if (/row-level|42501/i.test(one.error.message || '') || one.error.code === '42501') { r.rej = 1; r.dirty = 0; idbW(r); } else { lastErr = one.error.message; throw one.error; } }
      } else part.forEach((r, j) => { if (r.u === snap[j]) { r.dirty = 0; idbW(r); } });
    }
    let since = '1970-01-01T00:00:00Z'; try { since = localStorage.getItem('s2s_pf_pull') || since; } catch (e) { }
    let n = 0;
    for (; ;) {
      const q = await SB.from('perf_docs').select('col,id,doc,client_at,updated_at,updated_by,deleted').gt('updated_at', since).order('updated_at', { ascending: true }).limit(1000);
      if (q.error) { lastErr = q.error.message; throw q.error; }
      const rows = q.data || []; if (!rows.length) break;
      rows.forEach(x => { if (!mem[x.col]) return; const cur = mem[x.col].get(x.id); if (cur && cur.dirty && cur.u > x.client_at) return; const rec = { k: x.col + '|' + x.id, c: x.col, id: x.id, doc: x.doc, u: x.client_at, by: x.updated_by, dirty: 0, del: x.deleted ? 1 : 0 }; mem[x.col].set(x.id, rec); idbW(rec); n++; });
      since = rows[rows.length - 1].updated_at; try { localStorage.setItem('s2s_pf_pull', since); } catch (e) { }
      if (rows.length < 1000) break;
    }
    if (n) { ver++; PF.changed && PF.changed(); }
  } catch (e) { if (!lastErr) lastErr = String((e && e.message) || e); }
  finally { syncing = false; }
}
window.addEventListener('online', () => setTimeout(sync, 1500));
setInterval(() => { if (document.visibilityState === 'visible' && me()) sync(); }, 150000);

/* ═════════════ scoring ═════════════ */
const W = { Q1: 40, Q2: 30, Q3: 20, Q4: 10 };
const QN = { Q1: 'Urgent + Important', Q2: 'Important, not urgent', Q3: 'Urgent, not important', Q4: 'Not urgent, not important' };
const STAT = ['Not Started', 'In Progress', 'Complete', 'Blocked', 'Deferred'];
const TARGET = 80;
const num = v => { const n = parseFloat(v); return isFinite(n) ? n : 0; };
function score(tasks) {
  let tw = 0, cw = 0, planned = 0, done = 0, ev = 0, blocked = 0;
  (tasks || []).forEach(t => {
    if (!String(t.t || '').trim()) return;
    const w = W[t.q] || 0, p = Math.max(0, Math.min(100, num(t.pct)));
    planned++; tw += w; cw += w * p / 100; if (p >= 100) done++; if (String(t.ev || '').trim()) ev++; if (t.st === 'Blocked') blocked++;
  });
  return { pct: tw ? Math.round(cw / tw * 1000) / 10 : null, planned: planned, done: done, ev: ev, blocked: blocked };
}
const scoreCol = p => p == null ? '#94a3b8' : p >= TARGET ? 'var(--gn)' : p >= 60 ? 'var(--am)' : 'var(--rd)';
const dayDoc = (email, date) => get('days', email + '|' + date);
const cleared = (d, sc) => !!d && d.appr === 'Approved' && sc.pct != null && sc.pct >= TARGET;

/* ═════════════ who is who ═════════════ */
const isAdmin = () => { const u = (typeof CU !== 'undefined') ? CU : null; if (!u) return false; const a = Array.isArray(u.access) ? u.access : []; return u.type === 'superadmin' || u.type === 'admin' || a.indexOf('hr') >= 0 || a.indexOf('ed') >= 0 || ((typeof isExec === 'function') && isExec(u)); };
const me = () => meEmail();
const staffList = () => list('staff').filter(s => s.active !== false).sort((a, b) => String(a.name).localeCompare(String(b.name)));
const reportsOf = email => staffList().filter(s => lc(s.lm) === email);
const isManager = () => !!me() && reportsOf(me()).length > 0;
const canSee = email => isAdmin() || email === me() || (isManager() && lc((get('staff', email) || {}).lm) === me());
const visibleStaff = () => staffList().filter(s => canSee(s.email));
const canManage = email => {
  const u = (typeof CU !== 'undefined') ? CU : null; if (!u) return false;
  if (u.type === 'superadmin') return true;
  if (email === me()) return false;
  return isAdmin() || (isManager() && lc((get('staff', email) || {}).lm) === me());
};
function ensureMe() {
  const e = me(); if (!e || get('staff', e)) return;
  put('staff', e, { id: e, email: e, name: meName() || e, role: (CU.role || CU.dept || '').toString(), lm: '', lmName: '', active: true });
}

/* ═════════════ shell ═════════════ */
const S = PF.S = { tab: 'day', email: '', date: '', week: '', month: '', per: 'day', tpad: '' };
const X = PF.X = {}, TAB = {};
(function () {
  const st = document.createElement('style');
  st.textContent = `
#pg-perf .pf-tabs{display:flex;gap:2px;overflow-x:auto;border-bottom:1px solid var(--bd);margin:0 0 12px}
#pg-perf .pf-tab{padding:9px 13px;font-size:12px;font-weight:600;cursor:pointer;white-space:nowrap;border-bottom:2px solid transparent;color:var(--gr);display:flex;gap:6px;align-items:center}
#pg-perf .pf-tab.on{color:var(--og);border-bottom-color:var(--og)}
#pg-perf .pf-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:8px;margin-bottom:12px}
#pg-perf .pf-kpi{background:#fff;border:1px solid var(--bd);border-radius:10px;padding:9px 11px}
#pg-perf .pf-kpi b{display:block;font-size:20px;line-height:1.2;color:var(--nv)}#pg-perf .pf-kpi span{font-size:10.5px;color:var(--gr)}
#pg-perf .pf-bar{display:flex;gap:7px;flex-wrap:wrap;align-items:center;margin-bottom:10px}
#pg-perf .pf-in,#pg-perf .pf-bar select,#pg-perf .pf-bar input{border:1.5px solid var(--bd);border-radius:8px;padding:7px 9px;font-size:12px;font-family:var(--fn);background:#fff;outline:none;max-width:100%}
#pg-perf .pf-tbl{border-collapse:collapse;width:100%;font-size:11.5px}
#pg-perf .pf-tbl th{background:#f1f5f9;border:1px solid var(--bd);padding:6px 7px;text-align:left;font-size:10.5px;white-space:nowrap}
#pg-perf .pf-tbl td{border:1px solid var(--bd);padding:4px 5px;vertical-align:middle}
#pg-perf .pf-tbl td input,#pg-perf .pf-tbl td select{width:100%;border:1px solid transparent;border-radius:6px;padding:5px 6px;font-size:11.5px;font-family:var(--fn);background:transparent;box-sizing:border-box}
#pg-perf .pf-tbl td input:focus,#pg-perf .pf-tbl td select:focus{border-color:var(--og);background:#fff;outline:none}
#pg-perf .pf-wrap{overflow-x:auto;max-width:100%}
#pg-perf .pf-note{font-size:11px;color:var(--gr);line-height:1.5}
#pg-perf .pf-pbar{height:7px;background:#e2e8f0;border-radius:99px;overflow:hidden}#pg-perf .pf-pbar>i{display:block;height:100%}
#pg-perf .pf-day{display:inline-flex;flex-direction:column;align-items:center;justify-content:center;width:54px;height:50px;border-radius:9px;border:1px solid var(--bd);font-size:10px;cursor:pointer;background:#fff}
#pg-perf .pf-day b{font-size:13px}
.pf-ov{position:fixed;inset:0;background:rgba(15,23,42,.5);z-index:2500;display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:20px 10px}
.pf-md{background:#fff;border-radius:14px;max-width:560px;width:100%;padding:16px 18px;box-shadow:0 20px 50px rgba(0,0,0,.3);font-family:var(--fn)}
.pf-md h3{margin:0 0 8px;font-size:15px;color:var(--nv)}.pf-md .fl{margin-bottom:8px}.pf-md .fl label{font-size:11px;color:var(--gr);display:block;margin-bottom:3px}
.pf-md .fl input,.pf-md .fl select,.pf-md .fl textarea{width:100%;border:1.5px solid var(--bd);border-radius:8px;padding:7px 9px;font-size:12.5px;font-family:var(--fn);box-sizing:border-box;background:#fff}
`;
  document.head.appendChild(st);
})();
let modalEl = null;
function modal(html) {
  closeModal(); modalEl = document.createElement('div'); modalEl.className = 'pf-ov'; modalEl.innerHTML = `<div class="pf-md">${html}</div>`;
  modalEl.addEventListener('mousedown', e => { if (e.target === modalEl) closeModal(); });
  modalEl.addEventListener('click', e => { const t = e.target.closest('[data-a]'); if (t) { const f = X[t.dataset.a]; if (f) f(t.dataset.p, t, e); } });
  document.body.appendChild(modalEl);
}
function closeModal() { if (modalEl) { modalEl.remove(); modalEl = null; } }
const mval = id => { const e = modalEl && modalEl.querySelector('#' + id); return e ? String(e.value).trim() : ''; };
X.closeM = () => closeModal();
const FI = (id, l, v, x) => `<div class="fl"><label>${l}</label><input id="${id}" value="${esc(v || '')}" ${x || ''}></div>`;

function injectUI() {
  const content = document.querySelector('.content'); if (!content || $('pg-perf')) return;
  const pg = document.createElement('div'); pg.id = 'pg-perf'; pg.className = 'page'; pg.innerHTML = '<div id="pf-root"></div>'; content.appendChild(pg);
  const goals = document.querySelector(".sidebar .sbi[onclick*=\"nav('goals'\"]");
  if (goals && !document.querySelector('.sidebar .pf-nav')) { const b = document.createElement('div'); b.className = 'sbi pf-nav'; b.setAttribute('onclick', "nav('perf',this)"); b.innerHTML = '<i class="ti ti-checklist"></i>Daily Tracker <span class="sbb" id="pf-badge" style="display:none">0</span>'; goals.parentNode.insertBefore(b, goals.nextSibling); }
  const dg = document.querySelector("#mob-drawer .sbi[onclick*=\"nav('goals'\"]");
  if (dg && !document.querySelector('#mob-drawer .pf-nav')) { const b = document.createElement('div'); b.className = 'sbi pf-nav'; b.setAttribute('onclick', "nav('perf');closeDrawer()"); b.innerHTML = '<i class="ti ti-checklist"></i>Daily Tracker'; dg.parentNode.insertBefore(b, dg.nextSibling); }
  pg.addEventListener('click', e => { const t = e.target.closest('[data-a]'); if (t && pg.contains(t)) { const f = X[t.dataset.a]; if (f) f(t.dataset.p, t, e); } });
  pg.addEventListener('change', e => { const t = e.target.closest('[data-c]'); if (t) { const f = X[t.dataset.c]; if (f) f(t.dataset.p, t, e); } });
  pg.addEventListener('input', e => { const t = e.target.closest('[data-i]'); if (t) { const f = X[t.dataset.i]; if (f) f(t.dataset.p, t, e); } });
}
const TABS = () => [{ k: 'day', n: 'Today', i: 'checklist' }, { k: 'week', n: 'Week', i: 'calendar-week' }, { k: 'month', n: 'Month', i: 'calendar-month' }]
  .concat(isAdmin() || isManager() ? [{ k: 'team', n: 'Team', i: 'users' }] : []).concat(isAdmin() ? [{ k: 'staff', n: 'Staff list', i: 'settings' }] : []);
function defaults() {
  if (!S.date) S.date = today(); if (!S.week) S.week = monday(today()); if (!S.month) S.month = today().slice(0, 7); if (!S.tpad) S.tpad = today();
  if (!S.email || !canSee(S.email)) S.email = me();
}
function render() {
  const root = $('pf-root'); if (!root) return;
  ensureMe(); defaults();
  const tabs = TABS(); if (!tabs.find(t => t.k === S.tab)) S.tab = 'day';
  root.innerHTML = `<div class="ph"><div><div class="pt">Daily Tracker</div><div class="ps">Plan the day, score it, get it cleared.</div></div></div>
   <div class="pf-tabs">${tabs.map(t => `<div class="pf-tab${S.tab === t.k ? ' on' : ''}" data-a="tab" data-p="${t.k}"><i class="ti ti-${t.i}"></i>${t.n}</div>`).join('')}</div><div id="pf-body"></div>`;
  let h = ''; try { h = TAB[S.tab](); } catch (e) { console.error(e); h = '<div class="card" style="padding:14px">Something went wrong: ' + esc(e.message) + '</div>'; }
  $('pf-body').innerHTML = h; setBadge();
}
/* read-only summary for the staff activity report: per person, tasks planned and done and the average score in a date range */
PF.period = function (from, to) {
  const out = {};
  list('days').forEach(d => {
    if (d.sample || !d.date || d.date < from || d.date > to) return;
    const sc = score(d.tasks), o = out[lc(d.email)] = out[lc(d.email)] || { days: 0, planned: 0, done: 0, sum: 0, n: 0, cleared: 0, submitted: 0 };
    o.days++; o.planned += sc.planned; o.done += sc.done; if (sc.pct != null) { o.sum += sc.pct; o.n++; } if (cleared(d, sc)) o.cleared++; if (d.submitted) o.submitted++;
  });
  return out;
};PF.render = render; PF.changed = () => { if ($('pg-perf') && $('pg-perf').classList.contains('active') && !modalEl && !document.activeElement.closest('#pf-root input,#pf-root select,#pf-root textarea')) render(); };
const pending = () => visibleStaff().filter(s => s.email !== me() || (typeof CU !== 'undefined' && CU.type === 'superadmin')).reduce((n, s) => n + list('days').filter(d => d.email === s.email && d.submitted && d.appr === 'Pending').length, 0);
function setBadge() { const b = $('pf-badge'); if (!b) return; const n = (isAdmin() || isManager()) ? pending() : 0; b.textContent = n; b.style.display = n ? '' : 'none'; }
X.tab = p => { S.tab = p; render(); };
X.go = p => { const a = String(p).split('|'); S.tab = a[0]; if (a[1]) S.email = a[1]; if (a[2]) S.date = a[2]; if (a[3]) S.week = a[3]; if (a[4]) S.month = a[4]; render(); window.scrollTo(0, 0); };
const staffSelect = (c) => {
  const v = visibleStaff(); if (v.length < 2) return '';
  return `<select class="pf-in" data-c="${c}" style="min-width:200px">${v.map(s => `<option value="${esc(s.email)}"${s.email === S.email ? ' selected' : ''}>${esc(s.name)}${s.email === me() ? ' (me)' : ''}${s.sample ? ' *' : ''}</option>`).join('')}</select>`;
};
X.pickStaff = (p, el) => { S.email = el.value; render(); };
const pb = (v, c) => `<div class="pf-pbar"><i style="width:${Math.min(100, v || 0)}%;background:${c || scoreCol(v)}"></i></div>`;
const apprBadge = a => a === 'Approved' ? '<span class="bdg bg">Approved</span>' : a === 'Not Approved' ? '<span class="bdg br">Not approved</span>' : '<span class="bdg bn">Pending</span>';
const clearBadge = (d, sc) => cleared(d, sc) ? '<span class="bdg bg">CLEARED</span>' : '<span class="bdg bn">NOT CLEARED</span>';
const blank = () => ({ t: '', q: 'Q2', why: '', pct: 0, ev: '', st: 'Not Started', bl: '', nx: '', note: '' });

/* ═════════════ TODAY: the daily sheet ═════════════ */
function getDay(email, date, create) {
  let d = dayDoc(email, date);
  if (!d && create) { const st = get('staff', email) || {}; d = { id: email + '|' + date, email: email, date: date, tasks: [blank()], submitted: false, appr: 'Pending', cmt: '', lm: lc(st.lm) }; }
  return d;
}
function saveDay(d) { d.updatedAt = new Date().toISOString(); put('days', d.id, d); }
const locked = d => !!d && d.appr === 'Approved' && !isAdmin() && !(isManager() && canManage(d.email));
function kpiHTML(d) {
  const sc = score(d ? d.tasks : []);
  return `<div class="pf-kpis" id="pf-kpis"><div class="pf-kpi"><b style="color:${scoreCol(sc.pct)}">${sc.pct == null ? '-' : sc.pct + '%'}</b><span>Score (target ${TARGET}%)</span>${pb(sc.pct)}</div>
   <div class="pf-kpi"><b>${sc.pct == null ? '-' : sc.pct >= TARGET ? 'PASS' : 'REVIEW'}</b><span>Status</span></div><div class="pf-kpi"><b>${sc.done}/${sc.planned}</b><span>Tasks done</span></div>
   <div class="pf-kpi"><b>${sc.ev}</b><span>With evidence</span></div><div class="pf-kpi"><b style="color:${sc.blocked ? 'var(--rd)' : 'var(--nv)'}">${sc.blocked}</b><span>Blocked</span></div>
   <div class="pf-kpi"><b style="font-size:14px;margin-top:4px">${apprBadge(d ? d.appr : 'Pending')}</b><span>Manager</span></div><div class="pf-kpi"><b style="font-size:14px;margin-top:4px">${clearBadge(d, sc)}</b><span>Clearance</span></div></div>`;
}
function taskRow(d, i) {
  const t = d.tasks[i], lk = locked(d), dis = lk ? 'disabled' : '';
  return `<tr data-i="${i}"><td style="text-align:center;width:28px">${i + 1}</td>
   <td style="min-width:190px"><input data-c="tk" data-p="${i}|t" value="${esc(t.t)}" placeholder="Task or deliverable" ${dis}></td>
   <td style="width:64px"><select data-c="tk" data-p="${i}|q" ${dis} title="${QN[t.q]}">${['Q1', 'Q2', 'Q3', 'Q4'].map(q => `<option${t.q === q ? ' selected' : ''}>${q}</option>`).join('')}</select></td>
   <td style="min-width:130px"><input data-c="tk" data-p="${i}|why" value="${esc(t.why)}" placeholder="Expected output" ${dis}></td>
   <td style="width:72px"><input type="number" min="0" max="100" step="10" data-c="tk" data-p="${i}|pct" value="${t.pct}" ${dis} style="text-align:center"></td>
   <td style="min-width:130px"><input data-c="tk" data-p="${i}|ev" value="${esc(t.ev)}" placeholder="Link to evidence" ${dis}></td>
   <td style="width:104px"><select data-c="tk" data-p="${i}|st" ${dis}>${STAT.map(s => `<option${t.st === s ? ' selected' : ''}>${s}</option>`).join('')}</select></td>
   <td style="min-width:150px"><input data-c="tk" data-p="${i}|bl" value="${esc(t.bl)}" placeholder="Blocker, next action" ${dis}></td>
   <td style="white-space:nowrap;width:62px">${lk ? '' : `<button class="btn sm" data-a="tkDup" data-p="${i}" title="Copy task"><i class="ti ti-copy"></i></button><button class="btn sm" data-a="tkDel" data-p="${i}" title="Delete task"><i class="ti ti-trash"></i></button>`}</td></tr>`;
}
TAB.day = function () {
  const st = get('staff', S.email) || {}, d = dayDoc(S.email, S.date) || getDay(S.email, S.date, true), own = S.email === me(), lk = locked(d), mgr = canManage(S.email);
  const week = [0, 1, 2, 3, 4].map(i => addDays(monday(S.date), i));
  return `<div class="card"><div class="pf-bar">${staffSelect('pickStaff')}
   <button class="btn sm" data-a="step" data-p="-1"><i class="ti ti-chevron-left"></i></button><input type="date" class="pf-in" value="${S.date}" data-c="setDate"><button class="btn sm" data-a="step" data-p="1"><i class="ti ti-chevron-right"></i></button>
   <strong style="font-size:12.5px">${dayName(S.date)} ${nice(S.date)}</strong><span class="pf-note">${esc(st.name || '')}${st.role ? ', ' + esc(st.role) : ''}</span></div>
   <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">${week.map(k => { const x = dayDoc(S.email, k), sc = score(x ? x.tasks : []); return `<div class="pf-day" data-a="go" data-p="day|${esc(S.email)}|${k}" style="${k === S.date ? 'border-color:var(--og);background:#fff7ed' : ''}"><span>${dayName(k)} ${+k.slice(8)}</span><b style="color:${scoreCol(sc.pct)}">${sc.pct == null ? '-' : Math.round(sc.pct)}</b></div>`; }).join('')}</div>
   ${kpiHTML(d)}
   ${lk ? '<div class="pf-note" style="margin-bottom:8px">Approved and locked. Ask your manager to reopen.</div>' : ''}
   <div class="pf-wrap"><table class="pf-tbl"><thead><tr><th>#</th><th>Task</th><th>Q</th><th>Output</th><th>Done %</th><th>Evidence</th><th>Status</th><th>Blocker / next step</th><th></th></tr></thead><tbody id="pf-rows">${d.tasks.map((t, i) => taskRow(d, i)).join('')}</tbody></table></div>
   <div class="pf-note" style="margin-top:6px">Q1 urgent + important (40) · Q2 important (30) · Q3 urgent (20) · Q4 low value (10)</div>
   <div style="display:flex;gap:7px;flex-wrap:wrap;margin-top:10px">${lk ? '' : '<button class="btn sm" data-a="tkAdd"><i class="ti ti-plus"></i>Task</button><button class="btn sm" data-a="copyPrev"><i class="ti ti-copy"></i>Copy last day</button><button class="btn sm" data-a="fromPlan"><i class="ti ti-calendar-week"></i>From week plan</button>'}
    <span style="flex:1"></span>${(own || mgr) && !lk && !d.submitted ? '<button class="btn p sm" data-a="submitDay"><i class="ti ti-send"></i>Submit for approval</button>' : ''}${d.submitted && !lk && own ? '<span class="bdg ba">Submitted</span>' : ''}${isAdmin() || mgr ? '<button class="btn sm" data-a="clearDay"><i class="ti ti-trash"></i>Delete day</button>' : ''}</div></div>
   ${mgr || (isAdmin() && !own) ? approvalCard(d) : (d.cmt ? `<div class="card"><div class="pf-note"><strong>Manager comment:</strong> ${esc(d.cmt)}</div></div>` : '')}`;
};
function approvalCard(d) {
  return `<div class="card"><div style="font-weight:600;font-size:12.5px;margin-bottom:6px">Manager approval</div><div class="pf-bar"><select class="pf-in" id="ap_s">${['Pending', 'Approved', 'Not Approved'].map(s => `<option${d.appr === s ? ' selected' : ''}>${s}</option>`).join('')}</select>
   <input class="pf-in" id="ap_c" value="${esc(d.cmt || '')}" placeholder="Comment (blockers and workload count, not hours)" style="flex:1;min-width:220px"><button class="btn p sm" data-a="approve">Save</button></div></div>`;
}
X.setDate = (p, el) => { if (el.value) { S.date = el.value; render(); } };
X.step = p => { let d = S.date; do { d = addDays(d, +p); } while (dow(d) > 4); S.date = d; render(); };
function dayFor(create) { const d = getDay(S.email, S.date, create); return d; }
X.tk = (p, el) => {
  const [i, f] = p.split('|'), d = dayFor(true); if (!d.tasks[+i] || locked(d)) return; const t = d.tasks[+i];
  t[f] = f === 'pct' ? Math.max(0, Math.min(100, Math.round(num(el.value)))) : el.value;
  if (d.appr === 'Approved' && !isAdmin()) d.appr = 'Pending';
  if (f === 'pct') { if (t.st !== 'Blocked' && t.st !== 'Deferred') t.st = t.pct >= 100 ? 'Complete' : t.pct > 0 ? 'In Progress' : 'Not Started'; }
  if (f === 'st' && t.st === 'Complete') t.pct = 100;
  if (f === 'st' && t.st === 'Not Started') t.pct = 0;
  saveDay(d);
  const k = $('pf-kpis'); if (k) k.outerHTML = kpiHTML(d);
  if (f === 'pct' || f === 'st') { const tr = document.querySelector('#pf-rows tr[data-i="' + i + '"]'); if (tr) tr.outerHTML = taskRow(d, +i); }
};
X.tkAdd = () => { const d = dayFor(true); d.tasks.push(blank()); saveDay(d); render(); };
X.tkDup = i => { const d = dayFor(true); d.tasks.splice(+i + 1, 0, Object.assign({}, d.tasks[+i], { pct: 0, ev: '', st: 'Not Started' })); saveDay(d); render(); };
X.tkDel = i => { const d = dayFor(true); d.tasks.splice(+i, 1); if (!d.tasks.length) d.tasks.push(blank()); saveDay(d); render(); };
X.copyPrev = () => {
  let k = S.date, src = null; for (let n = 0; n < 14 && !src; n++) { k = addDays(k, -1); const x = dayDoc(S.email, k); if (x && x.tasks.some(t => t.t)) src = x; }
  if (!src) return bad('No earlier day to copy');
  const d = dayFor(true), had = d.tasks.some(t => t.t);
  if (had && !confirm('Replace today\'s tasks with the tasks from ' + nice(src.date) + '?')) return;
  d.tasks = src.tasks.filter(t => t.t).map(t => ({ t: t.t, q: t.q, why: t.why, pct: 0, ev: '', st: 'Not Started', bl: '', nx: t.nx || '', note: '' })); d.submitted = false; d.appr = 'Pending'; saveDay(d); tst('Copied from ' + nice(src.date)); render();
};
X.fromPlan = () => {
  const pl = get('plans', S.email + '|' + monday(S.date)); const open = pl ? pl.tasks.filter(t => t.t && t.st !== 'Complete') : [];
  if (!open.length) return bad('No open tasks in this week\'s plan');
  const d = dayFor(true); const have = new Set(d.tasks.map(t => t.t));
  d.tasks = d.tasks.filter(t => t.t).concat(open.filter(t => !have.has(t.t)).slice(0, 10).map(t => ({ t: t.t, q: t.q || 'Q2', why: t.kpi || '', pct: 0, ev: '', st: 'Not Started', bl: '', nx: '', note: '' })));
  if (!d.tasks.length) d.tasks = [blank()]; saveDay(d); render();
};
X.submitDay = () => { const d = dayFor(true); if (!d.tasks.some(t => t.t)) return bad('Add at least one task'); d.submitted = true; d.submittedAt = new Date().toISOString(); saveDay(d); tst('Submitted'); render(); };
X.approve = () => {
  const d = dayFor(true), a = $('ap_s').value, c = $('ap_c').value.trim();
  if (a === 'Not Approved' && !c) return bad('Add a comment');
  d.appr = a; d.cmt = c; d.apprBy = meName(); d.apprAt = new Date().toISOString(); saveDay(d); tst(a === 'Pending' ? 'Reopened' : a); render();
};
X.clearDay = () => { const d = dayDoc(S.email, S.date); if (!d) return; if (!confirm('Delete this day?')) return; del('days', d.id); tst('Deleted', 'ti-trash'); render(); };

/* ═════════════ WEEK: plan and summary ═════════════ */
function planDoc(email, week, create) { let p = get('plans', email + '|' + week); if (!p && create) p = { id: email + '|' + week, email: email, week: week, objective: '', tasks: [{ t: '', kpi: '', q: 'Q2', w: 0, owner: (get('staff', email) || {}).name || '', due: addDays(week, 4), st: 'Not Started', note: '' }], lm: lc((get('staff', email) || {}).lm) }; return p; }
const wkDays = w => [0, 1, 2, 3, 4].map(i => addDays(w, i));
function weekStats(email, week) {
  const days = wkDays(week).map(k => { const d = dayDoc(email, k), sc = score(d ? d.tasks : []); return { k: k, d: d, sc: sc, clear: cleared(d, sc) }; });
  const logged = days.filter(x => x.sc.pct != null), avg = logged.length ? Math.round(logged.reduce((a, x) => a + x.sc.pct, 0) / logged.length * 10) / 10 : null;
  return { days: days, logged: logged.length, avg: avg, cleared: days.filter(x => x.clear).length, done: days.reduce((a, x) => a + x.sc.done, 0), planned: days.reduce((a, x) => a + x.sc.planned, 0), ev: days.reduce((a, x) => a + x.sc.ev, 0), blocked: days.reduce((a, x) => a + x.sc.blocked, 0) };
}
function planProgress(p) { const ts = (p ? p.tasks : []).filter(t => t.t); const tw = ts.reduce((a, t) => a + num(t.w), 0); if (!ts.length) return null; const cw = ts.reduce((a, t) => a + (tw ? num(t.w) : 1) * (t.st === 'Complete' ? 1 : t.st === 'In Progress' ? 0.5 : 0), 0), den = tw || ts.length; return Math.round(cw / den * 100); }
function planRow(p, i, lk) {
  const t = p.tasks[i], dis = lk ? 'disabled' : '';
  return `<tr><td style="text-align:center">${i + 1}</td><td style="min-width:180px"><input data-c="pt" data-p="${i}|t" value="${esc(t.t)}" placeholder="Weekly task or deliverable" ${dis}></td><td style="min-width:130px"><input data-c="pt" data-p="${i}|kpi" value="${esc(t.kpi)}" placeholder="Expected output or KPI" ${dis}></td>
   <td style="width:62px"><select data-c="pt" data-p="${i}|q" ${dis}>${['Q1', 'Q2', 'Q3', 'Q4'].map(q => `<option${t.q === q ? ' selected' : ''}>${q}</option>`).join('')}</select></td><td style="width:66px"><input type="number" min="0" max="100" data-c="pt" data-p="${i}|w" value="${t.w || ''}" ${dis} style="text-align:center" placeholder="%"></td>
   <td style="min-width:100px"><input data-c="pt" data-p="${i}|owner" value="${esc(t.owner)}" ${dis}></td><td style="width:128px"><input type="date" data-c="pt" data-p="${i}|due" value="${t.due || ''}" ${dis}></td>
   <td style="width:104px"><select data-c="pt" data-p="${i}|st" ${dis}>${STAT.map(s => `<option${t.st === s ? ' selected' : ''}>${s}</option>`).join('')}</select></td><td style="min-width:120px"><input data-c="pt" data-p="${i}|note" value="${esc(t.note)}" placeholder="Notes, links" ${dis}></td>
   <td style="white-space:nowrap">${lk ? '' : `<button class="btn sm" data-a="ptDup" data-p="${i}"><i class="ti ti-copy"></i></button><button class="btn sm" data-a="ptDel" data-p="${i}"><i class="ti ti-trash"></i></button>`}</td></tr>`;
}
TAB.week = function () {
  const wk = S.week, p = planDoc(S.email, wk, false) || planDoc(S.email, wk, true), ws = weekStats(S.email, wk), lk = !(S.email === me() || canManage(S.email) || isAdmin());
  const prog = planProgress(p), saved = !!get('plans', p.id);
  return `<div class="card"><div class="pf-bar">${staffSelect('pickStaff')}<button class="btn sm" data-a="wkStep" data-p="-7"><i class="ti ti-chevron-left"></i></button><input type="date" class="pf-in" value="${wk}" data-c="setWeek" title="Any date in the week"><button class="btn sm" data-a="wkStep" data-p="7"><i class="ti ti-chevron-right"></i></button><strong style="font-size:12.5px">${nice(wk)} to ${nice(addDays(wk, 4))}</strong>
    <button class="btn sm" data-a="wkPrint" style="margin-left:auto"><i class="ti ti-printer"></i>Print</button></div>
   <div class="pf-kpis"><div class="pf-kpi"><b style="color:${scoreCol(ws.avg)}">${ws.avg == null ? '-' : ws.avg + '%'}</b><span>Average score</span></div><div class="pf-kpi"><b>${ws.logged}/5</b><span>Days logged</span></div><div class="pf-kpi"><b>${ws.cleared}</b><span>Days cleared</span></div><div class="pf-kpi"><b>${ws.done}/${ws.planned}</b><span>Tasks done</span></div><div class="pf-kpi"><b>${ws.ev}</b><span>With evidence</span></div><div class="pf-kpi"><b>${prog == null ? '-' : prog + '%'}</b><span>Plan progress</span></div></div>
   <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px">${ws.days.map(x => `<div class="pf-day" data-a="go" data-p="day|${esc(S.email)}|${x.k}" style="width:92px;height:62px"><span>${dayName(x.k)} ${+x.k.slice(8)}</span><b style="color:${scoreCol(x.sc.pct)}">${x.sc.pct == null ? '-' : Math.round(x.sc.pct) + '%'}</b><span>${x.d ? (x.d.appr === 'Approved' ? 'Approved' : x.d.submitted ? 'Submitted' : 'Draft') : ''}</span></div>`).join('')}</div>
   <div style="font-weight:600;font-size:12.5px;margin-bottom:4px">Weekly plan</div>
   <input class="pf-in" data-c="objective" value="${esc(p.objective || '')}" placeholder="Weekly objective" style="width:100%;margin-bottom:8px;box-sizing:border-box" ${lk ? 'disabled' : ''}>
   <div class="pf-wrap"><table class="pf-tbl"><thead><tr><th>#</th><th>Weekly task</th><th>Output / KPI</th><th>Q</th><th>Weight %</th><th>Owner</th><th>Due</th><th>Status</th><th>Notes</th><th></th></tr></thead><tbody>${p.tasks.map((t, i) => planRow(p, i, lk)).join('')}</tbody></table></div>
   <div style="display:flex;gap:7px;flex-wrap:wrap;margin-top:10px">${lk ? '' : `<button class="btn sm" data-a="ptAdd"><i class="ti ti-plus"></i>Task</button><button class="btn sm" data-a="copyWeek"><i class="ti ti-copy"></i>Copy last week</button>${saved ? '<button class="btn sm" data-a="delPlan"><i class="ti ti-trash"></i>Delete plan</button>' : ''}`}</div></div>`;
};
X.setWeek = (p, el) => { if (el.value) { S.week = monday(el.value); render(); } };
X.wkStep = p => { S.week = addDays(S.week, +p); render(); };
const planFor = () => planDoc(S.email, S.week, true);
const savePlan = p => put('plans', p.id, p);
X.objective = (p, el) => { const d = planFor(); d.objective = el.value; savePlan(d); };
X.pt = (p, el) => { const [i, f] = p.split('|'), d = planFor(); if (!d.tasks[+i]) return; d.tasks[+i][f] = f === 'w' ? Math.max(0, Math.min(100, num(el.value))) : el.value; savePlan(d); };
X.ptAdd = () => { const d = planFor(); d.tasks.push({ t: '', kpi: '', q: 'Q2', w: 0, owner: (get('staff', S.email) || {}).name || '', due: addDays(S.week, 4), st: 'Not Started', note: '' }); savePlan(d); render(); };
X.ptDup = i => { const d = planFor(); d.tasks.splice(+i + 1, 0, Object.assign({}, d.tasks[+i], { st: 'Not Started' })); savePlan(d); render(); };
X.ptDel = i => { const d = planFor(); d.tasks.splice(+i, 1); if (!d.tasks.length) d.tasks.push({ t: '', kpi: '', q: 'Q2', w: 0, owner: '', due: '', st: 'Not Started', note: '' }); savePlan(d); render(); };
X.copyWeek = () => {
  const src = get('plans', S.email + '|' + addDays(S.week, -7)); if (!src || !src.tasks.some(t => t.t)) return bad('No plan last week');
  const d = planFor(); if (d.tasks.some(t => t.t) && !confirm('Replace this week\'s plan?')) return;
  d.objective = src.objective; d.tasks = src.tasks.filter(t => t.t).map(t => Object.assign({}, t, { st: 'Not Started', due: t.due ? addDays(t.due, 7) : '' })); savePlan(d); tst('Copied'); render();
};
X.delPlan = () => { if (!confirm('Delete this week\'s plan?')) return; del('plans', S.email + '|' + S.week); render(); };

/* ═════════════ MONTH ═════════════ */
function monthStats(email, ym) {
  const end = monthEnd(ym), days = []; for (let k = ym + '-01'; k <= end; k = addDays(k, 1)) days.push(k);
  const rows = days.filter(k => dow(k) < 5).map(k => { const d = dayDoc(email, k), sc = score(d ? d.tasks : []); return { k: k, d: d, sc: sc, clear: cleared(d, sc) }; });
  const logged = rows.filter(r => r.sc.pct != null), avg = logged.length ? Math.round(logged.reduce((a, r) => a + r.sc.pct, 0) / logged.length * 10) / 10 : null;
  const planned = rows.reduce((a, r) => a + r.sc.planned, 0);
  return { rows: rows, logged: logged.length, avg: avg, pass: logged.filter(r => r.sc.pct >= TARGET).length, cleared: rows.filter(r => r.clear).length, done: rows.reduce((a, r) => a + r.sc.done, 0), planned: planned, ev: rows.reduce((a, r) => a + r.sc.ev, 0), blocked: rows.reduce((a, r) => a + r.sc.blocked, 0), working: rows.filter(r => r.k <= today()).length };
}
function monthWeeks(email, ym) {
  const ws = []; let w = monday(ym + '-01'); while (w <= monthEnd(ym)) { const s = weekStats(email, w); ws.push({ w: w, s: s }); w = addDays(w, 7); } return ws;
}
TAB.month = function () {
  const ym = S.month, ms = monthStats(S.email, ym), first = ym + '-01', lead = dow(first), end = monthEnd(ym);
  const cells = []; for (let i = 0; i < lead; i++) cells.push('<div></div>'); for (let k = first; k <= end; k = addDays(k, 1)) {
    if (dow(k) > 4) continue; const r = ms.rows.find(x => x.k === k);
    cells.push(`<div class="pf-day" data-a="go" data-p="day|${esc(S.email)}|${k}" style="width:100%;${k === today() ? 'border-color:var(--og)' : ''}${r.clear ? ';background:#f0fdf4' : ''}"><span>${+k.slice(8)}</span><b style="color:${scoreCol(r.sc.pct)}">${r.sc.pct == null ? '-' : Math.round(r.sc.pct)}</b></div>`);
  }
  // only weekdays in the grid: re-flow into 5 columns
  const flow = []; const pad = Math.min(lead, 4); for (let i = 0; i < (lead > 4 ? 0 : pad); i++) flow.push('<div></div>');
  const days = cells.filter(c => c !== '<div></div>');
  return `<div class="card"><div class="pf-bar">${staffSelect('pickStaff')}<button class="btn sm" data-a="moStep" data-p="-1"><i class="ti ti-chevron-left"></i></button><input type="month" class="pf-in" value="${ym}" data-c="setMonth"><button class="btn sm" data-a="moStep" data-p="1"><i class="ti ti-chevron-right"></i></button><strong style="font-size:12.5px">${monthLabel(ym)}</strong><button class="btn sm" data-a="moPrint" style="margin-left:auto"><i class="ti ti-printer"></i>Print</button></div>
   <div class="pf-kpis"><div class="pf-kpi"><b style="color:${scoreCol(ms.avg)}">${ms.avg == null ? '-' : ms.avg + '%'}</b><span>Average score</span></div><div class="pf-kpi"><b>${ms.logged}/${ms.working}</b><span>Days logged</span></div><div class="pf-kpi"><b>${ms.pass}</b><span>Days at ${TARGET}%+</span></div><div class="pf-kpi"><b>${ms.cleared}</b><span>Days cleared</span></div><div class="pf-kpi"><b>${ms.done}/${ms.planned}</b><span>Tasks done</span></div><div class="pf-kpi"><b>${ms.planned ? Math.round(ms.ev / ms.planned * 100) + '%' : '-'}</b><span>Evidence rate</span></div><div class="pf-kpi"><b>${ms.blocked}</b><span>Blocked</span></div></div>
   <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:6px;max-width:460px;margin-bottom:6px">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map(d => `<div class="pf-note" style="text-align:center">${d}</div>`).join('')}${Array(Math.min(dow(first), 4) * (dow(first) < 5 ? 1 : 0)).fill('<div></div>').join('')}${days.join('')}</div>
   <div class="pf-note" style="margin-bottom:10px">Green = cleared. Click a day to open.</div>
   <div class="pf-wrap"><table class="pf-tbl"><thead><tr><th>Week</th><th>Days logged</th><th>Average</th><th>Cleared</th><th>Tasks done</th></tr></thead><tbody>${monthWeeks(S.email, ym).map(x => `<tr><td><a href="#" data-a="go" data-p="week|${esc(S.email)}||${x.w}" style="color:var(--nv);font-weight:600">${shortD(x.w)} to ${shortD(addDays(x.w, 4))}</a></td><td>${x.s.logged}/5</td><td style="color:${scoreCol(x.s.avg)};font-weight:600">${x.s.avg == null ? '-' : x.s.avg + '%'}</td><td>${x.s.cleared}</td><td>${x.s.done}/${x.s.planned}</td></tr>`).join('')}</tbody></table></div></div>`;
};
X.setMonth = (p, el) => { if (el.value) { S.month = el.value; render(); } };
X.moStep = p => { const a = S.month.split('-'), d = new Date(Date.UTC(+a[0], +a[1] - 1 + +p, 1)); S.month = d.getUTCFullYear() + '-' + p2(d.getUTCMonth() + 1); render(); };

/* ═════════════ TEAM dashboard ═════════════ */
function periodRange() {
  if (S.per === 'day') return { from: S.tpad, to: S.tpad, label: nice(S.tpad) };
  if (S.per === 'week') { const m = monday(S.tpad); return { from: m, to: addDays(m, 4), label: shortD(m) + ' to ' + nice(addDays(m, 4)) }; }
  const ym = S.tpad.slice(0, 7); return { from: ym + '-01', to: monthEnd(ym), label: monthLabel(ym) };
}
function teamRows() {
  const r = periodRange();
  return visibleStaff().map(s => {
    const ds = []; for (let k = r.from; k <= r.to; k = addDays(k, 1)) { if (dow(k) > 4) continue; const d = dayDoc(s.email, k); if (d) ds.push({ d: d, sc: score(d.tasks) }); }
    const logged = ds.filter(x => x.sc.pct != null), avg = logged.length ? Math.round(logged.reduce((a, x) => a + x.sc.pct, 0) / logged.length * 10) / 10 : null;
    return { s: s, avg: avg, days: logged.length, planned: ds.reduce((a, x) => a + x.sc.planned, 0), done: ds.reduce((a, x) => a + x.sc.done, 0), ev: ds.reduce((a, x) => a + x.sc.ev, 0), blocked: ds.reduce((a, x) => a + x.sc.blocked, 0), pend: ds.filter(x => x.d.submitted && x.d.appr === 'Pending').length, clear: ds.filter(x => cleared(x.d, x.sc)).length, one: ds.length === 1 ? ds[0] : null };
  });
}
TAB.team = function () {
  const rows = teamRows().sort((a, b) => (b.avg == null ? -1 : b.avg) - (a.avg == null ? -1 : a.avg)), r = periodRange();
  const lg = rows.filter(x => x.avg != null), tavg = lg.length ? Math.round(lg.reduce((a, x) => a + x.avg, 0) / lg.length * 10) / 10 : null;
  const queue = []; visibleStaff().forEach(s => { if (s.email === me() && !(CU && CU.type === 'superadmin')) return; list('days').filter(d => d.email === s.email && d.submitted && d.appr === 'Pending').forEach(d => queue.push({ s: s, d: d, sc: score(d.tasks) })); });
  queue.sort((a, b) => a.d.date < b.d.date ? 1 : -1);
  return `<div class="card"><div class="pf-bar"><select class="pf-in" data-c="setPer">${[['day', 'Day'], ['week', 'Week'], ['month', 'Month']].map(x => `<option value="${x[0]}"${S.per === x[0] ? ' selected' : ''}>${x[1]}</option>`).join('')}</select>
   <button class="btn sm" data-a="tpStep" data-p="-1"><i class="ti ti-chevron-left"></i></button><input type="date" class="pf-in" value="${S.tpad}" data-c="setTpad"><button class="btn sm" data-a="tpStep" data-p="1"><i class="ti ti-chevron-right"></i></button><strong style="font-size:12.5px">${r.label}</strong><button class="btn sm" data-a="tpPrint" style="margin-left:auto"><i class="ti ti-printer"></i>Print</button></div>
   <div class="pf-kpis"><div class="pf-kpi"><b style="color:${scoreCol(tavg)}">${tavg == null ? '-' : tavg + '%'}</b><span>Team average</span></div><div class="pf-kpi"><b>${lg.length}/${rows.length}</b><span>Staff logged</span></div><div class="pf-kpi"><b>${lg.filter(x => x.avg >= TARGET).length}</b><span>At ${TARGET}%+</span></div><div class="pf-kpi"><b>${rows.reduce((a, x) => a + x.clear, 0)}</b><span>Days cleared</span></div><div class="pf-kpi"><b style="color:${queue.length ? 'var(--am)' : 'var(--nv)'}">${queue.length}</b><span>To approve</span></div></div>
   <div class="pf-wrap"><table class="pf-tbl"><thead><tr><th>Staff</th><th>Role</th><th>Score</th><th>Days</th><th>Tasks done</th><th>Evidence</th><th>Blocked</th><th>To approve</th><th>Cleared</th><th></th></tr></thead><tbody>
   ${rows.map(x => `<tr><td><strong>${esc(x.s.name)}</strong>${x.s.sample ? ' <span class="bdg bn">sample</span>' : ''}</td><td>${esc(x.s.role || '')}</td><td style="min-width:110px"><span style="font-weight:700;color:${scoreCol(x.avg)}">${x.avg == null ? '-' : x.avg + '%'}</span>${pb(x.avg)}</td><td>${x.days}</td><td>${x.done}/${x.planned}</td><td>${x.ev}</td><td>${x.blocked || '-'}</td><td>${x.pend || '-'}</td><td>${S.per === 'day' ? (x.one ? clearBadge(x.one.d, x.one.sc) : '-') : x.clear}</td><td><button class="btn sm" data-a="go" data-p="${S.per === 'month' ? 'month' : S.per === 'week' ? 'week' : 'day'}|${esc(x.s.email)}|${S.per === 'day' ? S.tpad : ''}|${S.per === 'week' ? monday(S.tpad) : ''}|${S.per === 'month' ? S.tpad.slice(0, 7) : ''}">Open</button></td></tr>`).join('') || '<tr><td colspan="10" style="padding:14px;text-align:center;color:var(--gr)">No staff yet. See Staff list.</td></tr>'}</tbody></table></div></div>
   ${queue.length ? `<div class="card"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px"><strong style="font-size:12.5px">Waiting for approval</strong><button class="btn sm" data-a="approveAll">Approve all at ${TARGET}%+</button></div>
   ${queue.slice(0, 40).map(q => `<div style="display:flex;gap:9px;align-items:center;padding:6px 0;border-top:1px solid #f1f5f9;font-size:12px"><div style="flex:1"><strong>${esc(q.s.name)}</strong> · ${dayName(q.d.date)} ${nice(q.d.date)}</div><span style="font-weight:700;color:${scoreCol(q.sc.pct)}">${q.sc.pct == null ? '-' : q.sc.pct + '%'}</span><button class="btn sm" data-a="go" data-p="day|${esc(q.s.email)}|${q.d.date}">Review</button></div>`).join('')}</div>` : ''}`;
};
X.setPer = (p, el) => { S.per = el.value; render(); };
X.setTpad = (p, el) => { if (el.value) { S.tpad = el.value; render(); } };
X.tpStep = p => { const n = +p; if (S.per === 'day') { let d = S.tpad; do { d = addDays(d, n); } while (dow(d) > 4); S.tpad = d; } else if (S.per === 'week') S.tpad = addDays(S.tpad, 7 * n); else { const a = S.tpad.split('-'), d = new Date(Date.UTC(+a[0], +a[1] - 1 + n, 1)); S.tpad = d.getUTCFullYear() + '-' + p2(d.getUTCMonth() + 1) + '-01'; } render(); };
X.approveAll = () => {
  let n = 0; visibleStaff().forEach(s => { if (s.email === me() && !(CU && CU.type === 'superadmin')) return; list('days').filter(d => d.email === s.email && d.submitted && d.appr === 'Pending').forEach(d => { const sc = score(d.tasks); if (sc.pct != null && sc.pct >= TARGET) { d.appr = 'Approved'; d.apprBy = meName(); d.apprAt = new Date().toISOString(); saveDay(d); n++; } }); });
  tst(n + ' approved'); render();
};

/* ═════════════ print ═════════════ */
const LRX = () => window.S2S_LR;
function pr(heading, label, widths, heads, rows, note) {
  const L = LRX(); if (!L || !L.printPortrait || !L.ptable) return bad('Printing is not ready. Reload the page.');
  L.printPortrait(heading, label, L.ptable(widths, heads, rows), note || '', ['Staff', 'Line manager']);
}
X.wkPrint = () => {
  const st = get('staff', S.email) || {}, ws = weekStats(S.email, S.week), p = get('plans', S.email + '|' + S.week);
  pr('WEEKLY PERFORMANCE: ' + shortD(S.week).toUpperCase() + ' TO ' + nice(addDays(S.week, 4)).toUpperCase(), (st.name || '').toUpperCase() + ', ' + (st.role || '').toUpperCase(), [70, 50, 50, 60, 60, 60, 60, 60], ['DAY', '~SCORE', '~TASKS', '~DONE', '~EVIDENCE', '~BLOCKED', 'MANAGER', 'CLEARED'], ws.days.map(x => [dayName(x.k) + ' ' + shortD(x.k), x.sc.pct == null ? '-' : x.sc.pct + '%', x.sc.planned, x.sc.done, x.sc.ev, x.sc.blocked, x.d ? x.d.appr : '-', x.clear ? 'Yes' : 'No']),
    'Average ' + (ws.avg == null ? '-' : ws.avg + '%') + '. Target ' + TARGET + '%. ' + ws.cleared + ' day(s) cleared. ' + (p && p.objective ? 'Objective: ' + p.objective : ''));
};
X.moPrint = () => {
  const st = get('staff', S.email) || {}, ms = monthStats(S.email, S.month);
  pr('MONTHLY PERFORMANCE: ' + monthLabel(S.month).toUpperCase(), (st.name || '').toUpperCase() + ', ' + (st.role || '').toUpperCase(), [70, 50, 50, 50, 60, 60, 60, 60], ['DAY', '~SCORE', '~TASKS', '~DONE', '~EVIDENCE', '~BLOCKED', 'MANAGER', 'CLEARED'], ms.rows.filter(r => r.d).map(x => [dayName(x.k) + ' ' + shortD(x.k), x.sc.pct == null ? '-' : x.sc.pct + '%', x.sc.planned, x.sc.done, x.sc.ev, x.sc.blocked, x.d.appr, x.clear ? 'Yes' : 'No']),
    'Average ' + (ms.avg == null ? '-' : ms.avg + '%') + ' over ' + ms.logged + ' days. ' + ms.pass + ' day(s) at ' + TARGET + '% or more, ' + ms.cleared + ' cleared. ' + ms.done + ' of ' + ms.planned + ' tasks done.');
};
X.tpPrint = () => {
  const rows = teamRows().sort((a, b) => (b.avg == null ? -1 : b.avg) - (a.avg == null ? -1 : a.avg)), r = periodRange();
  pr('TEAM PERFORMANCE: ' + r.label.toUpperCase(), 'ALL STAFF', [20, 100, 110, 44, 36, 50, 44, 44, 44], ['S/N', 'STAFF', 'ROLE', '~SCORE', '~DAYS', '~DONE', '~EVID.', '~BLOCK', '~CLEARED'], rows.map((x, i) => [i + 1, x.s.name, x.s.role || '', x.avg == null ? '-' : x.avg + '%', x.days, x.done + '/' + x.planned, x.ev, x.blocked, x.clear]), 'Score = weighted completion of planned tasks. Target ' + TARGET + '%.');
};

/* ═════════════ STAFF LIST + sample data ═════════════ */
const SAMPLE = [
  ['Orondaam Otto', 'Executive Director (ED)', ''], ['Abiola Awokiyesi', 'HR and Volunteer Operations Manager', 'Orondaam Otto'], ['Adekunle Idowu', 'Senior Project Manager', 'Orondaam Otto'],
  ['Elisha Omodojo', 'Documentary and Storytelling Lead', 'Lois Ifeanyichukwu'], ['Favour Oluwatunbi', 'Creative Media and Content Coordinator', 'Lois Ifeanyichukwu'], ['Hammed Balogun', 'Finance Manager', 'Orondaam Otto'],
  ['Henry Akodoye', 'Program Coordinator', 'Adekunle Idowu'], ['Lois Ifeanyichukwu', 'Head of Growth and Operations', 'Orondaam Otto'], ['Michael Reuben', 'Project Coordinator', 'Adekunle Idowu'],
  ['Oluyemi Alugo', 'Education and Innovation Manager', 'Orondaam Otto'], ['Praise Ntui', 'Creative Media Executive', 'Lois Ifeanyichukwu'], ['Hauwa Yahaya', 'Senior Partnership Manager', 'Orondaam Otto'],
  ['Patience Osinaike', 'Program Manager', 'Orondaam Otto'], ['Ifeoluwa Ojo', 'People Development and Community Manager', 'Abiola Awokiyesi'], ['Ekene Chukwuma', 'Admin and Logistics Manager', 'Lois Ifeanyichukwu'], ['Mojetoluwa Adedeji', 'Executive Assistant', 'Orondaam Otto']
];
const sampleEmail = n => 'sample.' + slug(n) + '@s2s.demo';
const TASKS = {
  lead: ['Review weekly programme report', 'Approve pending requisitions', 'Meet partners on funding update', 'Sign off monthly budget', 'Brief the team on priorities', 'Review risk register'],
  fin: ['Reconcile bank statements', 'Process approved payments', 'Update cash-flow forecast', 'File expense receipts', 'Prepare payroll inputs', 'Review vendor invoices'],
  hr: ['Update volunteer database', 'Schedule interviews', 'Send onboarding documents', 'Review leave requests', 'Run volunteer check-in call', 'Draft policy update'],
  prog: ['Visit learning centre and log findings', 'Update programme tracker', 'Prepare monthly M&E report', 'Coordinate teachers on lesson plans', 'Follow up on learner attendance', 'Plan community outreach'],
  media: ['Edit and publish story', 'Shoot field footage', 'Draft social media calendar', 'Design flyer for event', 'Write donor update', 'Archive photo and video files'],
  admin: ['Update asset register', 'Book transport for field team', 'Order office supplies', 'Prepare event logistics', 'Inspect facilities', 'Reconcile petty cash']
};
const POOL = n => /Executive Director|Head of Growth/.test(n[1]) ? 'lead' : /Finance/.test(n[1]) ? 'fin' : /HR|People/.test(n[1]) ? 'hr' : /Media|Documentary|Storytelling/.test(n[1]) ? 'media' : /Admin|Assistant/.test(n[1]) ? 'admin' : 'prog';
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
X.loadSample = () => {
  if (list('staff').some(s => s.sample) && !confirm('Sample data is already loaded. Load it again? Your edits to it will be reset.')) return;
  const byName = {}; SAMPLE.forEach(s => { byName[s[0]] = sampleEmail(s[0]); });
  SAMPLE.forEach(s => put('staff', sampleEmail(s[0]), { id: sampleEmail(s[0]), email: sampleEmail(s[0]), name: s[0], role: s[1], lm: s[2] ? byName[s[2]] : '', lmName: s[2], active: true, sample: true }));
  const t0 = new Date(); const days = []; for (let i = 0; i < 45; i++) { const d = new Date(t0); d.setDate(d.getDate() - i); if (d.getDay() > 0 && d.getDay() < 6) days.push(dkey(d)); } days.reverse();
  SAMPLE.forEach((s, si) => {
    const R = rng(1000 + si * 77), email = sampleEmail(s[0]), pool = TASKS[POOL(s)], skill = 0.72 + R() * 0.26, lmE = s[2] ? byName[s[2]] : '';
    days.forEach((k, di) => {
      if (R() < 0.07) return;                          // a day off
      const n = 4 + Math.floor(R() * 3), tasks = [];
      for (let j = 0; j < n; j++) {
        const q = R() < 0.25 ? 'Q1' : R() < 0.6 ? 'Q2' : R() < 0.85 ? 'Q3' : 'Q4', done = R() < skill, pct = done ? 100 : [0, 40, 50, 60, 80][Math.floor(R() * 5)];
        const st = pct >= 100 ? 'Complete' : pct === 0 ? (R() < 0.35 ? 'Blocked' : 'Not Started') : 'In Progress';
        tasks.push({ t: pool[(di + j * 2 + si) % pool.length], q: q, why: ['Report sent', 'Tracker updated', 'Approval received', 'Meeting held', 'Draft shared'][Math.floor(R() * 5)], pct: pct, ev: pct >= 100 ? 'https://drive.google.com/sample/' + slug(s[0]) + '-' + k + '-' + (j + 1) : '', st: st, bl: pct < 100 ? (st === 'Blocked' ? 'Waiting for input. Follow up tomorrow.' : 'Continue tomorrow') : '', nx: '', note: '' });
      }
      const sc = score(tasks), past = k < today(), appr = !past ? 'Pending' : (sc.pct >= TARGET ? (R() < 0.9 ? 'Approved' : 'Pending') : (R() < 0.4 ? 'Not Approved' : 'Pending'));
      put('days', email + '|' + k, { id: email + '|' + k, email: email, date: k, tasks: tasks, submitted: past, appr: appr, cmt: appr === 'Not Approved' ? 'Score below target. Let us review blockers.' : '', lm: lmE, sample: true });
    });
    for (let w = -3; w <= 0; w++) {
      const wk = addDays(monday(today()), w * 7);
      put('plans', email + '|' + wk, { id: email + '|' + wk, email: email, week: wk, objective: 'Deliver planned ' + pool[0].toLowerCase() + ' and keep trackers up to date', lm: lmE, sample: true, tasks: pool.slice(0, 4).map((t, j) => ({ t: t, kpi: ['One report', 'Tracker current', 'Approved', 'Done'][j], q: j === 0 ? 'Q1' : 'Q2', w: [40, 30, 20, 10][j], owner: s[0], due: addDays(wk, 4), st: w < 0 ? 'Complete' : ['In Progress', 'Not Started', 'Not Started', 'Not Started'][j], note: '' })) });
    }
  });
  tst('Sample data loaded: 16 staff, 45 days'); render();
};
X.delSample = () => {
  const n = list('staff').filter(s => s.sample).length; if (!n) return bad('No sample data');
  if (!confirm('Delete all sample data? Yours stays.')) return;
  ['staff', 'days', 'plans'].forEach(c => list(c).forEach(d => { if (d.sample) del(c, d.id); })); tst('Sample data deleted', 'ti-trash'); render();
};
TAB.staff = function () {
  const ls = staffList(), samp = ls.filter(s => s.sample).length;
  return `<div class="card"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:10px"><div><div class="ct">Staff list</div><div class="cs">Who is tracked and who approves them.</div></div>
   <div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn p sm" data-a="stEdit" data-p=""><i class="ti ti-plus"></i>Add staff</button><button class="btn sm" data-a="stImport">Import from directory</button><button class="btn sm" data-a="loadSample">Load sample data</button>${samp ? '<button class="btn sm" data-a="delSample"><i class="ti ti-trash"></i>Delete sample data</button>' : ''}</div></div>
   <div class="pf-wrap"><table class="pf-tbl"><thead><tr><th>Name</th><th>Role</th><th>Email</th><th>Line manager</th><th>Days</th><th></th></tr></thead><tbody>
   ${ls.map(s => `<tr><td><strong>${esc(s.name)}</strong>${s.sample ? ' <span class="bdg bn">sample</span>' : ''}</td><td>${esc(s.role || '')}</td><td style="font-size:10.5px">${esc(s.email)}</td><td>${esc((get('staff', lc(s.lm)) || {}).name || s.lmName || '-')}</td><td>${list('days').filter(d => d.email === s.email).length}</td><td style="white-space:nowrap"><button class="btn sm" data-a="stEdit" data-p="${esc(s.email)}">Edit</button> <button class="btn sm" data-a="stDup" data-p="${esc(s.email)}" title="Copy this person with their tasks"><i class="ti ti-copy"></i></button> <button class="btn sm" data-a="stDel" data-p="${esc(s.email)}"><i class="ti ti-trash"></i></button></td></tr>`).join('') || '<tr><td colspan="6" style="padding:14px;text-align:center;color:var(--gr)">No staff yet.</td></tr>'}</tbody></table></div></div>`;
};
X.stEdit = email => {
  const s = email ? get('staff', email) : { name: '', role: '', email: '', lm: '' }, ls = staffList();
  modal(`<h3>${email ? 'Edit staff' : 'Add staff'}</h3>${FI('s_name', 'Name', s.name)}${FI('s_role', 'Role', s.role)}${FI('s_email', 'Work email', s.email, email ? 'readonly' : '')}
   <div class="fl"><label>Line manager</label><select id="s_lm"><option value="">None</option>${ls.filter(x => x.email !== email).map(x => `<option value="${esc(x.email)}"${lc(s.lm) === x.email ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select></div>
   <div style="display:flex;gap:7px;justify-content:flex-end"><button class="btn" data-a="closeM">Cancel</button><button class="btn p" data-a="stSave" data-p="${esc(email || '')}">Save</button></div>`);
};
X.stSave = email => {
  const name = mval('s_name'), role = mval('s_role'), em = lc(email || mval('s_email')) || sampleEmail(name); if (!name) return bad('Enter a name');
  if (!email && get('staff', em)) return bad('That email is already listed');
  const lm = mval('s_lm'), old = email ? get('staff', email) : {};
  put('staff', em, Object.assign({}, old, { id: em, email: em, name: name, role: role, lm: lm, lmName: (get('staff', lm) || {}).name || '', active: true }));
  list('days').filter(d => d.email === em && d.lm !== lm).forEach(d => { d.lm = lm; put('days', d.id, d); });
  closeModal(); tst('Saved'); render();
};
X.stDup = email => {
  const s = get('staff', email); if (!s) return; const n = prompt('Name for the copy:', s.name + ' (copy)'); if (!n) return;
  const em = sampleEmail(n) + '.' + uid().slice(-3); put('staff', em, Object.assign({}, s, { id: em, email: em, name: n, sample: s.sample }));
  list('days').filter(d => d.email === email).forEach(d => { const id = em + '|' + d.date; put('days', id, Object.assign({}, d, { id: id, email: em, appr: 'Pending', submitted: false, tasks: d.tasks.map(t => Object.assign({}, t)) })); });
  list('plans').filter(p => p.email === email).forEach(p => { const id = em + '|' + p.week; put('plans', id, Object.assign({}, p, { id: id, email: em, tasks: p.tasks.map(t => Object.assign({}, t)) })); });
  tst('Copied'); render();
};
X.stDel = email => {
  const s = get('staff', email); if (!s) return; const n = list('days').filter(d => d.email === email).length;
  if (!confirm('Delete ' + s.name + ' and ' + n + ' day records?')) return;
  del('staff', email); list('days').filter(d => d.email === email).forEach(d => del('days', d.id)); list('plans').filter(p => p.email === email).forEach(p => del('plans', p.id)); tst('Deleted', 'ti-trash'); render();
};
X.stImport = () => {
  let n = 0; (typeof STAFF !== 'undefined' ? STAFF : []).forEach(s => { if (s.s === 'Resigned' || !s.n) return; const em = lc(s.email) || ('staff.' + slug(s.n) + '@s2s.local'); if (get('staff', em) || list('staff').some(x => lc(x.name) === lc(s.n))) return; put('staff', em, { id: em, email: em, name: s.n, role: s.r || '', lm: '', lmName: '', active: true }); n++; });
  tst(n ? n + ' added' : 'Nobody new to add'); render();
};

/* ═════════════ wire up ═════════════ */
(function () {
  const _nav = window.nav; window.nav = nav = function (id, el) { const r = _nav.apply(this, arguments); if (id === 'perf') { injectUI(); onReady(() => { render(); sync(); }); } return r; };
  const _launch = window.launch; window.launch = launch = function () { const r = _launch.apply(this, arguments); setTimeout(() => { injectUI(); onReady(() => { ensureMe(); setBadge(); sync(); }); }, 1600); return r; };
  injectUI(); loadAll();
  setInterval(() => { if (ready) { injectUI(); } }, 4000);
})();
