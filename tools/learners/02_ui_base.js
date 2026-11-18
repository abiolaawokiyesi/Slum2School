/* ═══════════════════════════════════════════════════════════════════════════
   Learner Records · page shell, navigation, modal, overview
   ═══════════════════════════════════════════════════════════════════════════ */
const S = LR.S = { tab: 'ov', classId: '', date: '', session: '', term: 1, sub: {}, q: '', fStatus: 'Active', fClass: '' };
const TAB = {}, AFTER = {}, X = LR.X = {};
const TABS = [
  { k: 'ov', n: 'Overview', i: 'layout-dashboard' },
  { k: 'reg', n: 'Learners', i: 'users' },
  { k: 'att', n: 'Attendance', i: 'calendar-check' },
  { k: 'sc', n: 'Broadsheet', i: 'table' },
  { k: 'prog', n: 'Progress', i: 'chart-line' },
  { k: 'checks', n: 'Checks and returns', i: 'list-check' },
  { k: 'trace', n: 'Tracing', i: 'map-search' },
  { k: 'setup', n: 'Setup', i: 'settings', admin: true },
  { k: 'data', n: 'Data and privacy', i: 'shield-lock' }
];
const ini = n => String(n || '?').split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();
const sevBadge = s => s === 'overdue' ? '<span class="bdg br">Overdue</span>' : s === 'due' ? '<span class="bdg ba">Due</span>' : '<span class="bdg bn">To do</span>';
const empty = t => `<div style="padding:16px;text-align:center;color:var(--gr);font-size:12px">${t}</div>`;
const mask = p => { p = String(p || ''); return p.length > 5 ? p.slice(0, 4) + ' ••• ' + p.slice(-3) : p; };

/* ── styles ── */
(function () {
  const st = document.createElement('style');
  st.textContent = `
#pg-learners .lr-tabs{display:flex;gap:2px;overflow-x:auto;border-bottom:1px solid var(--bd);margin:0 0 12px;scrollbar-width:thin}
#pg-learners .lr-tab{padding:9px 12px;font-size:12px;font-weight:600;cursor:pointer;white-space:nowrap;border-bottom:2px solid transparent;color:var(--gr);display:flex;gap:6px;align-items:center}
#pg-learners .lr-tab.on{color:var(--og);border-bottom-color:var(--og)}
#pg-learners .lr-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:9px;margin-bottom:12px}
#pg-learners .lr-kpi{background:#fff;border:1px solid var(--bd);border-radius:10px;padding:10px 12px}
#pg-learners .lr-kpi b{display:block;font-size:21px;color:var(--nv);line-height:1.2}
#pg-learners .lr-kpi span{font-size:10.5px;color:var(--gr)}
#pg-learners .lr-bar{display:flex;gap:7px;flex-wrap:wrap;align-items:center;margin-bottom:10px}
#pg-learners .lr-bar select,#pg-learners .lr-bar input,#pg-learners .lr-in{border:1.5px solid var(--bd);border-radius:8px;padding:7px 9px;font-size:12px;font-family:var(--fn);background:#fff;outline:none;max-width:100%}
#pg-learners .lr-tbl{border-collapse:collapse;width:100%;font-size:11.5px}
#pg-learners .lr-tbl th{background:#f1f5f9;border:1px solid var(--bd);padding:6px 7px;text-align:left;font-size:10.5px;white-space:nowrap}
#pg-learners .lr-tbl td{border:1px solid var(--bd);padding:5px 7px;vertical-align:middle}
#pg-learners .lr-tbl tr:hover td{background:#fafbfc}
#pg-learners .lr-wrap{overflow-x:auto;max-width:100%}
#pg-learners .lr-seg{display:inline-flex;border:1px solid var(--bd);border-radius:8px;overflow:hidden;background:#fff}
#pg-learners .lr-seg button{border:0;border-right:1px solid var(--bd);background:#fff;padding:6px 10px;font-size:11.5px;font-weight:600;cursor:pointer;color:#64748b;min-width:34px}
#pg-learners .lr-seg button:last-child{border-right:0}
#pg-learners .lr-seg button.on.P{background:#dcfce7;color:#166534}
#pg-learners .lr-seg button.on.L{background:#fef3c7;color:#92400e}
#pg-learners .lr-seg button.on.A{background:#fee2e2;color:#991b1b}
#pg-learners .lr-seg button.on.E{background:#e0e7ff;color:#3730a3}
#pg-learners .lr-seg button.on.V{background:#dcfce7;color:#166534}
#pg-learners .lr-seg button.on.N{background:#fee2e2;color:#991b1b}
#pg-learners .lr-seg button.on.U{background:#fef3c7;color:#92400e}
#pg-learners .lr-sc{width:46px;border:1px solid var(--bd);border-radius:5px;padding:4px 3px;text-align:center;font-size:11.5px;font-family:var(--fn)}
#pg-learners .lr-sc.bad{border-color:#dc2626;background:#fef2f2}
#pg-learners .lr-note{font-size:11px;color:var(--gr);line-height:1.5}
#pg-learners .lr-chip{display:inline-block;background:#f1f5f9;border-radius:99px;padding:2px 9px;font-size:10.5px;margin:1px 2px 1px 0}
#pg-learners .lr-pbar{height:7px;background:#e2e8f0;border-radius:99px;overflow:hidden}
#pg-learners .lr-pbar>i{display:block;height:100%;background:var(--gn)}
#pg-learners .lr-sticky th:first-child,#pg-learners .lr-sticky td:first-child{position:sticky;left:0;background:#fff;z-index:1}
#pg-learners .lr-sticky th:first-child{background:#f1f5f9}
.lr-ov{position:fixed;inset:0;background:rgba(15,23,42,.5);z-index:2500;display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:20px 10px}
.lr-md{background:#fff;border-radius:14px;max-width:720px;width:100%;padding:16px 18px;box-shadow:0 20px 50px rgba(0,0,0,.3);font-family:var(--fn)}
.lr-md.wide{max-width:980px}
.lr-md h3{margin:0 0 8px;font-size:15px;color:var(--nv)}
.lr-md .fl{margin-bottom:8px}
.lr-md .fl label{font-size:11px;color:var(--gr);display:block;margin-bottom:3px}
.lr-md .fl input,.lr-md .fl select,.lr-md .fl textarea{width:100%;border:1.5px solid var(--bd);border-radius:8px;padding:7px 9px;font-size:12.5px;font-family:var(--fn);background:#fff;box-sizing:border-box}
.lr-md .g2{display:grid;grid-template-columns:1fr 1fr;gap:9px}.lr-md .g3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:9px}
@media(max-width:640px){.lr-md .g2,.lr-md .g3{grid-template-columns:1fr}}
`;
  document.head.appendChild(st);
})();

/* ── modal ── */
let modalEl = null;
function modal(html, wide) {
  closeModal();
  modalEl = document.createElement('div'); modalEl.className = 'lr-ov';
  modalEl.innerHTML = `<div class="lr-md${wide ? ' wide' : ''}">${html}</div>`;
  modalEl.addEventListener('mousedown', e => { if (e.target === modalEl) closeModal(); });
  modalEl.addEventListener('click', e => { const t = e.target.closest('[data-a]'); if (t && modalEl.contains(t)) { const f = X[t.dataset.a]; if (f) f(t.dataset.p, t, e); } });
  modalEl.addEventListener('change', e => { const t = e.target.closest('[data-c]'); if (t) { const f = X[t.dataset.c]; if (f) f(t.dataset.p, t, e); } });
  modalEl.addEventListener('input', e => { const t = e.target.closest('[data-i]'); if (t) { const f = X[t.dataset.i]; if (f) f(t.dataset.p, t, e); } });
  document.body.appendChild(modalEl);
  return modalEl;
}
function closeModal() { if (modalEl) { modalEl.remove(); modalEl = null; } }
const mval = id => { const e = modalEl && modalEl.querySelector('#' + id); return e ? (e.type === 'checkbox' ? e.checked : String(e.value).trim()) : ''; };
const tst = (m, i) => { try { toast(m, i || 'ti-check'); } catch (e) { } };
const bad = m => tst(m, 'ti-alert-circle');

/* ── shell ── */
function injectUI() {
  const content = document.querySelector('.content');
  if (!content || $('pg-learners')) return;
  const pg = document.createElement('div'); pg.id = 'pg-learners'; pg.className = 'page';
  pg.innerHTML = '<div id="lr-root"></div>';
  content.appendChild(pg);
  const sbs = [...document.querySelectorAll('.sidebar .sb-sec')].find(e => /Communication/i.test(e.textContent));
  if (sbs && !document.querySelector('.sidebar .lr-only')) {
    const a = document.createElement('div'); a.className = 'sb-sec lr-only'; a.style.display = 'none'; a.textContent = 'Learners';
    const b = document.createElement('div'); b.className = 'sbi lr-only'; b.style.display = 'none'; b.setAttribute('onclick', "nav('learners',this)"); b.innerHTML = '<i class="ti ti-school"></i>Learner Records <span class="sbb" id="lr-nav-badge" style="display:none">0</span>';
    sbs.parentNode.insertBefore(a, sbs); sbs.parentNode.insertBefore(b, sbs);
  }
  const dr = document.querySelector('#mob-drawer .sbi[onclick*="requisition"]');
  if (dr && !document.querySelector('#mob-drawer .lr-only')) {
    const b = document.createElement('div'); b.className = 'sbi lr-only'; b.style.display = 'none'; b.setAttribute('onclick', "nav('learners');closeDrawer()"); b.innerHTML = '<i class="ti ti-school"></i>Learner Records';
    dr.parentNode.insertBefore(b, dr.nextSibling);
  }
  pg.addEventListener('click', e => { const t = e.target.closest('[data-a]'); if (t && pg.contains(t)) { const f = X[t.dataset.a]; if (f) f(t.dataset.p, t, e); } });
  pg.addEventListener('change', e => { const t = e.target.closest('[data-c]'); if (t) { const f = X[t.dataset.c]; if (f) f(t.dataset.p, t, e); } });
  pg.addEventListener('input', e => { const t = e.target.closest('[data-i]'); if (t) { const f = X[t.dataset.i]; if (f) f(t.dataset.p, t, e); } });
}
function applyNav() {
  const show = !!access().level;
  document.querySelectorAll('.lr-only').forEach(e => { e.style.display = show ? '' : 'none'; });
}
function setBadge() {
  const b = $('lr-nav-badge'); if (!b) return;
  try { const n = tasks().filter(t => t.sev === 'overdue').length; b.textContent = n; b.style.display = n ? '' : 'none'; } catch (e) { }
}
LR.syncBadge = () => { const e = $('lr-sync'); if (e) e.innerHTML = syncHTML(); };
function syncHTML() {
  const s = LR.syncState();
  if (s.memoryOnly) return '<span style="color:var(--rd)">This browser cannot keep records on the device. Use a normal (not private) window.</span>';
  if (!s.cloud) return '<span style="color:var(--am)">Offline. Everything you enter is saved on this device and uploads when you are back online' + (s.dirty ? ' (' + s.dirty + ' waiting)' : '') + '.</span>';
  if (s.err) return '<span style="color:var(--rd)">Cloud sync problem: ' + esc(s.err) + '</span>';
  if (s.dirty) return '<span style="color:var(--am)">' + s.dirty + ' change' + (s.dirty === 1 ? '' : 's') + ' uploading…</span>';
  return '<span style="color:var(--gn)">Saved and synced' + (s.last ? ' at ' + p2(s.last.getHours()) + ':' + p2(s.last.getMinutes()) : '') + '.</span>' + (s.rejected ? ' <span class="lr-note">' + s.rejected + ' change(s) were not accepted by the server (not your class).</span>' : '');
}
function defaultsFromCalendar() {
  const ct = currentTerm(); if (!S.session) { S.session = ct.session; S.term = ct.term; }
  if (!S.date) S.date = today();
  if (!S.classId) { const m = myClasses(); S.classId = m.length ? m[0].id : ''; }
  if (S.classId && !canClass(S.classId)) { const m = myClasses(); S.classId = m.length ? m[0].id : ''; }
}
function render() {
  const root = $('lr-root'); if (!root) return;
  const a = access();
  if (!a.level) { root.innerHTML = '<div class="card">' + empty('You do not have access to learner records. Ask HR to add you under Setup > Teachers and classes.') + '</div>'; return; }
  defaultsFromCalendar();
  const tabs = TABS.filter(t => !t.admin || a.level === 'admin');
  if (!tabs.find(t => t.k === S.tab)) S.tab = 'ov';
  const keep = $('lr-body') ? $('lr-body').scrollTop : 0;
  root.innerHTML = `<div class="ph"><div><div class="pt">Learner Records</div><div class="ps">One record for every learner, from Early Class to SSS 3 · ${a.level === 'admin' ? 'Records administrator (all classes)' : 'Teacher (' + a.classes.length + ' class' + (a.classes.length === 1 ? '' : 'es') + ')'} · <span id="lr-sync">${syncHTML()}</span></div></div>
    <div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn sm" data-a="syncNow" title="Upload and download changes now"><i class="ti ti-refresh"></i>Sync</button></div></div>
    <div class="lr-tabs">${tabs.map(t => `<div class="lr-tab${S.tab === t.k ? ' on' : ''}" data-a="tab" data-p="${t.k}"><i class="ti ti-${t.i}"></i>${t.n}</div>`).join('')}</div>
    <div id="lr-body"></div>`;
  let html = '';
  try { html = TAB[S.tab](); } catch (e) { console.error(e); html = '<div class="card">' + empty('Something went wrong showing this page: ' + esc(e.message)) + '</div>'; }
  $('lr-body').innerHTML = html;
  if (AFTER[S.tab]) { try { AFTER[S.tab](); } catch (e) { console.error(e); } }
  setBadge();
}
LR.render = render;
let changeTimer = null;
LR.changed = () => { clearTimeout(changeTimer); changeTimer = setTimeout(() => { applyNav(); if ($('pg-learners') && $('pg-learners').classList.contains('active') && !modalEl && !document.activeElement.closest('#lr-root input,#lr-root select,#lr-root textarea')) render(); else setBadge(); }, 400); };
X.tab = p => { S.tab = p; render(); };
X.syncNow = async () => { tst('Syncing…', 'ti-refresh'); await sync(); render(); };
X.go = p => { const a = String(p).split('|'); S.tab = a[0]; if (a[1]) S.sub[a[0]] = a[1]; if (a[2]) S.classId = a[2]; render(); window.scrollTo(0, 0); };
LR.open = function () { injectUI(); onReady(() => { applyNav(); render(); sync(); }); };

/* ── class picker used by many tabs ── */
function classSelect(id, val, onchange) {
  const cs = myClasses();
  return `<select class="lr-in" ${id ? 'id="' + id + '"' : ''} data-c="${onchange}">${cs.length ? cs.map(c => `<option value="${c.id}"${c.id === val ? ' selected' : ''}>${esc(c.name)} (${esc(lvName(c.level))})</option>`).join('') : '<option value="">No class yet</option>'}</select>`;
}
const noClass = () => `<div class="card">${empty(isAdmin() ? 'No classes yet. Go to Setup and add your classes first.' : 'You have not been given a class yet. Ask HR to assign you under Setup > Teachers and classes.')}${isAdmin() ? '<div style="text-align:center"><button class="btn p" data-a="tab" data-p="setup">Open Setup</button></div>' : ''}</div>`;
const teachersOf = classId => list('access').filter(a => a.role === 'teacher' && (a.classes || []).indexOf(classId) >= 0).map(a => a.name || a.email);
const pct = (a, b) => b ? Math.round(a / b * 100) : null;
const pbar = v => `<div class="lr-pbar"><i style="width:${v || 0}%;${v != null && v < 60 ? 'background:var(--rd)' : v != null && v < 85 ? 'background:var(--am)' : ''}"></i></div>`;

/* ═════════════ overview ═════════════ */
TAB.ov = function () {
  const a = access(), t = today(), my = myClasses(), vis = visibleLearners().filter(isActive);
  const ct = currentTerm();
  let sub = 0, tot = 0, P = 0, N = 0; my.forEach(c => { if (!rosterOf(c.id).length) return; tot++; const d = attDoc(c.id, t); if (d) { sub++; (d.r || []).forEach(id => { N++; const x = (d.x && d.x[id]) || 'P'; if (x === 'P' || x === 'L') P++; }); } });
  const tk = tasks(), over = tk.filter(x => x.sev === 'overdue').length;
  const cases = openCases().filter(c => canClass(c.classId)).length;
  const unacc = visibleLearners().filter(l => l.status === 'Unaccounted For').length;
  const rows = my.map(c => {
    const ros = rosterOf(c.id), d = attDoc(c.id, t), tr = termRange(ct.term), st = tr ? classAttStats(c.id, tr.start, t < tr.end ? t : tr.end) : { pct: null };
    const bs = classBroadsheet(c.id, ct.session, ct.term), avgs = bs.rows.filter(r => r.calc.avg != null).map(r => r.calc.avg);
    const avg = avgs.length ? r1(avgs.reduce((x, y) => x + y, 0) / avgs.length) : null;
    const cs = openCases().filter(x => x.classId === c.id).length;
    return `<tr><td><strong>${esc(c.name)}</strong><div class="lr-note">${esc(lvName(c.level))}${teachersOf(c.id).length ? ' · ' + esc(teachersOf(c.id).join(', ')) : ''}</div></td><td>${ros.length}</td>
      <td>${!isSchoolDay(t) ? '<span class="lr-note">Not a school day</span>' : d ? '<span class="bdg bg">Taken ' + esc(d.at ? d.at.slice(11, 16) : '') + '</span>' : '<span class="bdg br">Not taken</span>'}</td>
      <td style="min-width:110px">${st.pct == null ? '-' : st.pct + '%'}${pbar(st.pct)}</td><td>${avg == null ? '-' : avg + ' ' + (bandFor(avg) || {}).grade}</td><td>${cs || '-'}</td>
      <td><button class="btn sm" data-a="go" data-p="att||${c.id}">Register</button> <button class="btn sm" data-a="go" data-p="sc||${c.id}">Scores</button></td></tr>`;
  }).join('');
  return `${!my.length ? noClass() : ''}
  <div class="lr-kpis">
    <div class="lr-kpi"><b>${vis.length}</b><span>Learners enrolled now</span></div>
    <div class="lr-kpi"><b>${tot ? sub + '/' + tot : '-'}</b><span>Registers taken today</span></div>
    <div class="lr-kpi"><b>${N ? pct(P, N) + '%' : '-'}</b><span>Present today</span></div>
    <div class="lr-kpi"><b style="color:${over ? 'var(--rd)' : 'var(--gn)'}">${over}</b><span>Overdue tasks</span></div>
    <div class="lr-kpi"><b style="color:${cases ? 'var(--am)' : 'var(--nv)'}">${cases}</b><span>Open tracing cases</span></div>
    <div class="lr-kpi"><b style="color:${unacc ? 'var(--rd)' : 'var(--nv)'}">${unacc}</b><span>Unaccounted for</span></div>
  </div>
  <div class="card"><div class="ch"><div><div class="ct">What needs doing</div><div class="cs">Built from your registers, returns and checks. ${esc(ct.session)}, Term ${ct.term}</div></div></div>
    ${tk.length ? tk.slice(0, 25).map(x => `<div style="display:flex;gap:9px;align-items:center;padding:8px 10px;border:1px solid var(--bd);border-radius:8px;margin-bottom:5px;background:#fff;flex-wrap:wrap"><div style="flex:1;min-width:200px;font-size:12px"><strong>${esc(x.classId ? className(x.classId) : '')}</strong>${x.classId ? ' · ' : ''}${esc(x.title)}<div class="lr-note">Due ${nice(x.due)}</div></div>${sevBadge(x.sev)}<button class="btn sm" data-a="go" data-p="${x.tab}|${x.sub || ''}|${x.classId || ''}">Open</button></div>`).join('') + (tk.length > 25 ? '<div class="lr-note" style="text-align:center">…and ' + (tk.length - 25) + ' more</div>' : '') : empty('Nothing is overdue. Well done.')}
  </div>
  ${my.length ? `<div class="card"><div class="ch"><div class="ct">Classes at a glance</div></div><div class="lr-wrap"><table class="lr-tbl"><thead><tr><th>Class</th><th>Learners</th><th>Today's register</th><th>Term attendance</th><th>Average score</th><th>Cases</th><th></th></tr></thead><tbody>${rows}</tbody></table></div></div>` : ''}`;
};

/* ── hook into the rest of the portal ── */
(function () {
  const _nav = window.nav;
  window.nav = nav = function (id, el) { const r = _nav.apply(this, arguments); if (id === 'learners') LR.open(); return r; };
  const _launch = window.launch;
  window.launch = launch = function () {
    const r = _launch.apply(this, arguments);
    setTimeout(() => { injectUI(); onReady(() => { applyNav(); setBadge(); sync(); try { scanTracing(access().level === 'admin'); } catch (e) { } }); }, 1500);
    return r;
  };
  const _logout = window.logout;
  window.logout = logout = function () { closeModal(); accCache.key = ''; return _logout.apply(this, arguments); };
  injectUI();
  loadAll().then(() => { applyNav(); setBadge(); });
  /* the portal can restore a signed-in session before this module exists, so keep the menu in step */
  setInterval(() => { if (ready) { applyNav(); } }, 2500);
  setInterval(() => { if (ready && access().level) setBadge(); }, 60000);
})();
