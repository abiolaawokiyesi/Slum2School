'use strict';
/* ═══════════════════════════════════════════════════════════════════════════
   v6.15 · Staff activity report
   Each device records, for the person signed in, one small summary per day:
   when they were first and last active, how long, which pages, how many sessions
   and which device. That summary is sent to HR, the Executive Director and
   admins, who see it by day, week and month next to clock-ins, the daily
   tracker and requisitions. Nothing typed, no screens, no document contents.
   ═══════════════════════════════════════════════════════════════════════════ */
if (window.__s2sAct) return; window.__s2sAct = true;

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
const monday = k => addDays(k, -((new Date(U(k)).getUTCDay() + 6) % 7));
const nice = k => { if (!k) return '-'; const a = String(k).slice(0, 10).split('-'); return (+a[2]) + ' ' + MON[+a[1] - 1].slice(0, 3) + ' ' + a[0]; };
const kv = { get: (k, d) => { try { const v = DB.kv.get(k); return v == null ? d : v; } catch (e) { return d; } }, set: (k, v) => { try { DB.kv.set(k, v); } catch (e) { } } };
const me = () => (typeof CU !== 'undefined' && CU) ? lc(CU.email) : '';
const inApp = () => { const a = $('app'); return !!(a && a.classList.contains('on')); };
const pageId = () => { const p = document.querySelector('.page.active'); return p ? String(p.id || '').replace(/^pg-/, '') : ''; };
const cloudOn = () => { try { return !!(navigator.onLine !== false && typeof SB_READY !== 'undefined' && SB_READY && SB && CU); } catch (e) { return false; } };
const say = (m, i) => { try { toast(m, i || 'ti-check'); } catch (e) { } };
const isAdminNow = () => { const u = (typeof CU !== 'undefined') ? CU : null; if (!u) return false; const a = Array.isArray(u.access) ? u.access : []; return u.type === 'superadmin' || u.type === 'admin' || a.indexOf('hr') >= 0 || a.indexOf('ed') >= 0; };
const hm = s => { s = Math.max(0, Math.round(s || 0)); const h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60); return h ? h + 'h ' + p2(m) + 'm' : m + 'm'; };
const hmin = m => hm((m || 0) * 60);

/* ═════════════ 1 · this device ═════════════ */
function deviceLabel() {
  const ua = navigator.userAgent || '', brand = (navigator.userAgentData && navigator.userAgentData.platform) || '';
  const os = /Android/i.test(ua) ? 'Android' : /iPhone|iPad|iPod/i.test(ua) ? 'iPhone/iPad' : /Windows/i.test(ua) ? 'Windows' : /Mac OS X|Macintosh/i.test(ua) ? 'Mac' : /CrOS/i.test(ua) ? 'Chromebook' : /Linux/i.test(ua) ? 'Linux' : (brand || 'Device');
  const br = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Browser';
  let app = false; try { app = !!(window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true; } catch (e) { }
  return os + ' · ' + br + (app ? ' (installed app)' : '');
}
function device() {
  let d = null; try { d = JSON.parse(localStorage.getItem('s2s_device') || 'null'); } catch (e) { }
  if (!d || !d.id) { d = { id: Math.random().toString(36).slice(2, 10), at: new Date().toISOString() }; }
  d.label = deviceLabel(); try { localStorage.setItem('s2s_device', JSON.stringify(d)); } catch (e) { }
  return d;
}
const logKey = () => 's2s_act_' + me().replace(/[^a-z0-9]+/g, '_');
const dirtyKey = () => logKey() + '_dirty';
let lastInput = Date.now(), lastTick = 0, curSig = '';
['pointerdown', 'keydown', 'touchstart', 'scroll', 'click'].forEach(ev => document.addEventListener(ev, () => { lastInput = Date.now(); }, { capture: true, passive: true }));

function dayLog(create) {
  const key = logKey(), all = kv.get(key, {}), d = today();
  if (!all[d] && create) { const dv = device(); all[d] = { dev: dv.id, label: dv.label, first: new Date().toISOString(), last: new Date().toISOString(), secs: 0, sess: 0, acts: 0, pages: {}, visits: {} }; }
  return { all, rec: all[d], d };
}
function touch(mut) {
  if (!inApp() || !me()) return;
  const x = dayLog(true), r = x.rec; mut(r); r.last = new Date().toISOString();
  const dev = device(); r.dev = dev.id; r.label = dev.label;
  const keys = Object.keys(x.all).sort(); while (keys.length > 100) delete x.all[keys.shift()];
  kv.set(logKey(), x.all);
  const dirty = kv.get(dirtyKey(), {}); dirty[x.d] = 1; kv.set(dirtyKey(), dirty); schedule();
}
/* every 10 seconds the person is actually using the portal counts as 10 seconds of activity */
setInterval(() => {
  if (!inApp() || document.hidden || Date.now() - lastInput > 90000) return;
  const now = Date.now(), gap = lastTick ? now - lastTick : 0; lastTick = now;
  touch(r => { r.secs += 10; const p = pageId() || 'dashboard'; r.pages[p] = (r.pages[p] || 0) + 10; if (!gap || gap > 30 * 60000) r.sess++; });
}, 10000);
document.addEventListener('click', () => { if (inApp()) { const t = Date.now(); if (t - (window.__s2sActT || 0) > 1500) { window.__s2sActT = t; touch(r => { r.acts++; }); } } }, true);
const _nav = window.nav;
window.nav = nav = function (id) { const r = _nav.apply(this, arguments); try { if (id && inApp()) touch(x => { x.visits[id] = (x.visits[id] || 0) + 1; }); } catch (e) { } return r; };

/* ── send the day's summary to the cloud (quietly, in the background) ── */
let timer = null, pushing = false;
function schedule() { clearTimeout(timer); timer = setTimeout(push, 120000); }
async function push() {
  if (pushing || !cloudOn() || !me()) return; pushing = true;
  try {
    const all = kv.get(logKey(), {}), dirty = kv.get(dirtyKey(), {}), ds = Object.keys(dirty); if (!ds.length) return;
    const nm = ((CU.firstName || '') + ' ' + (CU.lastName || '')).trim();
    const rows = ds.filter(d => all[d]).map(d => { const r = all[d]; return { email: me(), name: nm, staff_id: CU.staffId || null, dept: CU.dept || null, work_date: d, device_id: r.dev, device_label: r.label, first_seen: r.first, last_seen: r.last, active_secs: r.secs, sessions: r.sess, actions: r.acts, pages: r.pages, visits: r.visits, app_version: window.S2S_VERSION || '', updated_at: new Date().toISOString() }; });
    if (!rows.length) return;
    const res = await SB.from('staff_activity').upsert(rows, { onConflict: 'email,work_date,device_id' });
    if (res && res.error) return;                        // table not created yet: keep the summary and try again later
    ds.forEach(d => { if (d !== today()) delete dirty[d]; }); kv.set(dirtyKey(), dirty);
  } catch (e) { } finally { pushing = false; }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) push(); });
window.addEventListener('online', () => setTimeout(push, 2000));
window.addEventListener('pagehide', () => { try { push(); } catch (e) { } });
/* once per device and version, tell the person what is shared */
function notice() {
  try {
    const v = window.S2S_VERSION || '', k = 's2s_act_notice'; if (localStorage.getItem(k) === v) return;
    localStorage.setItem(k, v); say('Your activity on this portal (sign-ins, pages, time active and your device) is reported to HR.', 'ti-info-circle');
  } catch (e) { }
}

/* ═════════════ 2 · the report for admins ═════════════ */
const R = { per: 'week', date: '', dept: '', q: '', rows: null, loading: false, err: '' };
function range() {
  const d = R.date || today();
  if (R.per === 'day') return { from: d, to: d, label: nice(d) };
  if (R.per === 'week') { const m = monday(d); return { from: m, to: addDays(m, 6), label: nice(m) + ' to ' + nice(addDays(m, 6)) }; }
  const ym = d.slice(0, 7), a = ym.split('-'), last = K(Date.UTC(+a[0], +a[1], 0)); return { from: ym + '-01', to: last, label: MON[+a[1] - 1] + ' ' + a[0] };
}
const shift = n => { const d = R.date || today(); R.date = R.per === 'day' ? addDays(d, n) : R.per === 'week' ? addDays(d, 7 * n) : (() => { const a = d.split('-'); return K(Date.UTC(+a[0], +a[1] - 1 + n, 1)); })(); };
function minsOf(r) {
  if (+r.minutes > 0) return +r.minutes;
  if (Array.isArray(r.punches) && r.punches.length) { let t = 0; r.punches.forEach(p => { const a = Date.parse(p.in || p.clockIn || p.start), b = Date.parse(p.out || p.clockOut || p.end); if (a && b && b > a) t += (b - a) / 60000; }); if (t) return t; }
  const a = Date.parse(r.clockIn), b = Date.parse(r.clockOut); return a && b && b > a ? (b - a) / 60000 : 0;
}
const staffRoster = () => { try { return STAFF.filter(s => s.s !== 'Resigned' && s.emp !== 'outsourced' && s.n); } catch (e) { return []; } };
const nm = (a, b) => { try { return window.s2sNameMatch ? window.s2sNameMatch(a, b) : lc(a) === lc(b); } catch (e) { return lc(a) === lc(b); } };

async function fetchActivity(from, to) {
  const mine = kv.get(logKey(), {}), out = [];
  if (cloudOn()) {
    try {
      const res = await SB.from('staff_activity').select('*').gte('work_date', from).lte('work_date', to).limit(10000);
      if (res && !res.error && res.data) { R.err = ''; return res.data; }
      R.err = res && res.error ? String(res.error.message || '') : '';
    } catch (e) { R.err = String(e && e.message || e); }
  }
  Object.keys(mine).forEach(d => { if (d >= from && d <= to) { const r = mine[d]; out.push({ email: me(), name: CU ? ((CU.firstName || '') + ' ' + (CU.lastName || '')).trim() : '', work_date: d, device_id: r.dev, device_label: r.label, first_seen: r.first, last_seen: r.last, active_secs: r.secs, sessions: r.sess, actions: r.acts, pages: r.pages, visits: r.visits, local: true }); } });
  return out;
}
function build(act, from, to) {
  const roster = staffRoster(), att = (kv.get('att_records', []) || []).filter(r => r.date >= from && r.date <= to);
  const reqs = (kv.get('requisitions', []) || []).filter(r => { const d = String(r.created || '').slice(0, 10); return d >= from && d <= to && r.status !== 'Draft'; });
  let perf = {}; try { if (window.S2S_PF && S2S_PF.period) perf = S2S_PF.period(from, to) || {}; } catch (e) { }
  const people = []; const used = {};
  const mk = (s, email, name) => ({ name: name || s.n, email: lc(email || s.email), dept: s ? (s.d || '') : '', role: s ? (s.r || '') : '', staff: s, days: {}, devs: {}, secs: 0, sess: 0, acts: 0, last: '', pages: {}, att: { days: {}, mins: 0 }, req: { n: 0, amt: 0 }, pf: null });
  roster.forEach(s => people.push(mk(s)));
  const find = (email, name) => people.find(p => (p.email && p.email === lc(email)) || (name && nm(p.name, name)));
  act.forEach(a => {
    let p = find(a.email, a.name); if (!p) { p = mk(null, a.email, a.name || a.email); p.other = true; people.push(p); }
    p.days[a.work_date] = 1; p.secs += +a.active_secs || 0; p.sess += +a.sessions || 0; p.acts += +a.actions || 0;
    if (a.device_id) p.devs[a.device_id] = a.device_label || a.device_id;
    if (a.last_seen && a.last_seen > p.last) p.last = a.last_seen;
    Object.keys(a.pages || {}).forEach(k => { p.pages[k] = (p.pages[k] || 0) + (+a.pages[k] || 0); });
  });
  att.forEach(r => { const p = find(r.email, r.name); if (!p) return; p.att.days[r.date] = 1; p.att.mins += minsOf(r); });
  reqs.forEach(r => { const p = find(r.email, r.requester); if (!p) return; p.req.n++; p.req.amt += +r.amount || 0; });
  people.forEach(p => { const k = p.email; if (k && perf[k]) p.pf = perf[k]; });
  return people.sort((a, b) => (a.other ? 1 : 0) - (b.other ? 1 : 0) || String(a.dept).localeCompare(b.dept) || String(a.name).localeCompare(b.name));
}
async function load() {
  if (R.loading) return; R.loading = true; paint();
  try { const r = range(); const act = await fetchActivity(r.from, r.to); R.rows = build(act, r.from, r.to); R.act = act; }
  catch (e) { R.err = String(e && e.message || e); R.rows = []; }
  R.loading = false; paint();
}
const topPages = p => Object.keys(p.pages).sort((a, b) => p.pages[b] - p.pages[a]).slice(0, 3).map(k => k + ' ' + hm(p.pages[k])).join(', ');
function visible() {
  const q = lc(R.q);
  return (R.rows || []).filter(p => (!R.dept || (R.dept === 'Unassigned' ? !p.dept : p.dept === R.dept)) && (!q || lc(p.name + ' ' + p.dept + ' ' + p.role).indexOf(q) >= 0));
}
function totals(rows) {
  const t = { n: rows.length, active: 0, secs: 0, att: 0, mins: 0, req: 0, done: 0, planned: 0 };
  rows.forEach(p => { if (p.secs > 0) t.active++; t.secs += p.secs; t.att += Object.keys(p.att.days).length; t.mins += p.att.mins; t.req += p.req.n; if (p.pf) { t.done += p.pf.done; t.planned += p.pf.planned; } });
  return t;
}
function paint() {
  const root = $('act-root'); if (!root) return;
  if (!isAdminNow()) { root.innerHTML = '<div class="card" style="padding:16px;font-size:12.5px">Only HR, the Executive Director and admins can see this report.</div>'; return; }
  const r = range(), rows = visible(), t = totals(rows);
  const depts = [...new Set((R.rows || []).map(p => p.dept || 'Unassigned'))].sort();
  const seg = (k, l) => '<button class="btn sm' + (R.per === k ? ' p' : '') + '" onclick="s2sActPer(\'' + k + '\')">' + l + '</button>';
  let h = '<div class="ph"><div><div class="pt">Staff activity</div><div class="ps">What staff did on the portal and on their devices. Shared with HR, the ED and admins.</div></div></div>' +
    '<div class="card"><div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">' + seg('day', 'Day') + seg('week', 'Week') + seg('month', 'Month') +
    '<button class="btn sm" onclick="s2sActShift(-1)" title="Earlier"><i class="ti ti-chevron-left"></i></button><strong style="font-size:12.5px;min-width:170px;text-align:center">' + esc(r.label) + '</strong><button class="btn sm" onclick="s2sActShift(1)" title="Later"><i class="ti ti-chevron-right"></i></button>' +
    '<input type="date" class="fsel" style="height:30px" value="' + esc(R.date || today()) + '" onchange="s2sActDate(this.value)">' +
    '<select class="fsel" style="height:30px;max-width:200px" onchange="s2sActDept(this.value)"><option value="">All departments</option>' + depts.map(d => '<option' + (d === R.dept ? ' selected' : '') + '>' + esc(d) + '</option>').join('') + '</select>' +
    '<input class="srch" style="max-width:180px;height:30px" placeholder="Search staff" value="' + esc(R.q) + '" oninput="s2sActQ(this.value)">' +
    '<span style="margin-left:auto;display:flex;gap:6px;flex-wrap:wrap"><button class="btn sm" onclick="s2sActLoad()"><i class="ti ti-refresh"></i>Refresh</button><button class="btn sm" onclick="s2sActCopy()"><i class="ti ti-copy"></i>Copy summary</button><button class="btn sm" onclick="s2sActCSV()"><i class="ti ti-download"></i>CSV</button><button class="btn p sm" onclick="s2sActPrint()"><i class="ti ti-printer"></i>Print</button></span></div></div>';
  if (R.err) h += '<div class="card" style="font-size:11.5px;color:#92400e;background:#fffbeb;border:1px solid #fde68a">Showing this device only: the cloud could not be read' + (/relation|exist|schema/i.test(R.err) ? ' (run supabase/16_v615_staff_activity.sql)' : '') + '.</div>';
  if (R.loading && !R.rows) h += '<div class="card" style="padding:16px;font-size:12px;color:var(--gr)">Loading…</div>';
  else {
    h += '<div class="sgrid"><div class="sc n"><div class="sl">Active on the portal</div><div class="sv">' + t.active + ' / ' + t.n + '</div><div class="ss">staff in this period</div></div>' +
      '<div class="sc g"><div class="sl">Time on the portal</div><div class="sv">' + hm(t.secs) + '</div><div class="ss">all staff together</div></div>' +
      '<div class="sc o"><div class="sl">Clock-in days</div><div class="sv">' + t.att + '</div><div class="ss">' + hmin(t.mins) + ' worked</div></div>' +
      '<div class="sc n"><div class="sl">Tasks done</div><div class="sv">' + t.done + ' / ' + t.planned + '</div><div class="ss">daily tracker</div></div></div>';
    h += '<div class="card"><div style="overflow-x:auto"><table style="font-size:11.5px"><thead><tr><th>Staff</th><th>Department</th><th>Devices</th><th class="r">Active days</th><th class="r">Time</th><th class="r">Sessions</th><th>Last active</th><th class="r">Clock-in days</th><th class="r">Hours</th><th class="r">Tasks</th><th class="r">Score</th><th class="r">Requisitions</th><th></th></tr></thead><tbody>' +
      (rows.length ? rows.map((p, i) => { const ad = Object.keys(p.days).length, cd = Object.keys(p.att.days).length, devs = Object.keys(p.devs).map(k => p.devs[k]);
        return '<tr><td><strong>' + esc(p.name) + '</strong><div style="font-size:9.5px;color:var(--gr)">' + esc(p.role || (p.other ? 'Not on the staff register' : '')) + '</div></td><td>' + esc(p.dept || '-') + '</td>' +
          '<td style="font-size:10.5px">' + (devs.length ? devs.map(esc).join('<br>') : '<span style="color:var(--gr)">-</span>') + '</td>' +
          '<td class="r">' + (ad ? ad : '<span class="bdg br">None</span>') + '</td><td class="r">' + (p.secs ? hm(p.secs) : '-') + '</td><td class="r">' + (p.sess || '-') + '</td>' +
          '<td style="font-size:10.5px">' + (p.last ? esc(new Date(p.last).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })) : '-') + '</td>' +
          '<td class="r">' + (cd || '-') + '</td><td class="r">' + (p.att.mins ? hmin(p.att.mins) : '-') + '</td>' +
          '<td class="r">' + (p.pf ? p.pf.done + '/' + p.pf.planned : '-') + '</td><td class="r">' + (p.pf && p.pf.n ? Math.round(p.pf.sum / p.pf.n) + '%' : '-') + '</td>' +
          '<td class="r">' + (p.req.n || '-') + '</td><td><button class="btn sm" title="Pages and days" onclick="s2sActDetail(' + R.rows.indexOf(p) + ')"><i class="ti ti-list-details"></i></button></td></tr>'; }).join('') : '<tr><td colspan="13" style="text-align:center;color:var(--gr);padding:14px">Nobody matches.</td></tr>') +
      '</tbody></table></div><div style="font-size:10.5px;color:var(--gr);margin-top:8px">Time counts only while the portal is open and in use. Clock-ins, the daily tracker and requisitions come from their own records.</div></div>';
  }
  root.innerHTML = h;
}
window.s2sActPer = k => { R.per = k; R.rows = null; load(); };
window.s2sActShift = n => { shift(n); R.rows = null; load(); };
window.s2sActDate = v => { if (v) { R.date = v; R.rows = null; load(); } };
window.s2sActDept = v => { R.dept = v; paint(); };
window.s2sActQ = v => { R.q = v; const a = document.activeElement; paint(); const e = document.querySelector('#act-root .srch'); if (e && a && a.classList.contains('srch')) { e.focus(); e.setSelectionRange(e.value.length, e.value.length); } };
window.s2sActLoad = () => { R.rows = null; load(); };
window.s2sActDetail = function (i) {
  const p = (R.rows || [])[i]; if (!p) return; const r = range();
  const days = (R.act || []).filter(a => (p.email && lc(a.email) === p.email) || nm(a.name, p.name)).sort((a, b) => a.work_date < b.work_date ? -1 : 1);
  let m = $('act-modal'); if (m) m.remove(); m = document.createElement('div'); m.id = 'act-modal'; m.className = 'modal-overlay'; m.style.zIndex = 1500; m.onclick = e => { if (e.target === m) m.remove(); };
  const t = x => x ? new Date(x).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '-';
  m.innerHTML = '<div class="modal" style="max-width:640px"><div class="modal-hdr"><div class="modal-title">' + esc(p.name) + ' · ' + esc(r.label) + '</div><button class="modal-x" onclick="document.getElementById(\'act-modal\').remove()"><i class="ti ti-x"></i></button></div>' +
    (days.length ? '<div style="overflow-x:auto"><table style="font-size:11.5px"><thead><tr><th>Day</th><th>First</th><th>Last</th><th class="r">Time</th><th>Device</th><th>Pages</th></tr></thead><tbody>' + days.map(a => '<tr><td>' + esc(nice(a.work_date)) + '</td><td>' + t(a.first_seen) + '</td><td>' + t(a.last_seen) + '</td><td class="r">' + hm(a.active_secs) + '</td><td style="font-size:10.5px">' + esc(a.device_label || '') + '</td><td style="font-size:10.5px">' + esc(Object.keys(a.pages || {}).sort((x, y) => a.pages[y] - a.pages[x]).slice(0, 4).map(k => k + ' ' + hm(a.pages[k])).join(', ')) + '</td></tr>').join('') + '</tbody></table></div>' : '<div style="padding:14px;color:var(--gr);font-size:12px">No portal activity recorded in this period.</div>') +
    '<div style="margin-top:10px"><button class="btn" onclick="document.getElementById(\'act-modal\').remove()">Close</button></div></div>';
  document.body.appendChild(m);
};
function summaryText(rows) {
  const r = range(), t = totals(rows);
  const idle = rows.filter(p => !Object.keys(p.days).length && !p.other).map(p => p.name);
  return 'S2S staff activity, ' + r.label + '\n' + t.active + ' of ' + t.n + ' staff were active on the portal (' + hm(t.secs) + ' in total). ' + t.att + ' clock-in days, ' + hmin(t.mins) + ' worked. Tasks done ' + t.done + ' of ' + t.planned + '. Requisitions raised ' + t.req + '.' +
    (idle.length ? '\nNo portal activity: ' + idle.join(', ') + '.' : '') + '\nFull report: Staff activity in the S2S portal.';
}
window.s2sActCopy = function () {
  const txt = summaryText(visible());
  if (navigator.share) { navigator.share({ title: 'S2S staff activity', text: txt }).catch(() => { }); return; }
  try { navigator.clipboard.writeText(txt).then(() => say('Summary copied. Paste it into an email or chat.', 'ti-copy')); } catch (e) { say('Could not copy', 'ti-alert-circle'); }
};
window.s2sActCSV = function () {
  const rows = visible(), r = range(); if (!rows.length) { say('Nothing to export', 'ti-alert-circle'); return; }
  const q = v => { v = v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
  const out = [['Period', 'Staff', 'Department', 'Designation', 'Devices', 'Active days', 'Portal time (min)', 'Sessions', 'Last active', 'Clock-in days', 'Hours worked', 'Tasks done', 'Tasks planned', 'Tracker score %', 'Requisitions', 'Top pages']]
    .concat(rows.map(p => [r.label, p.name, p.dept, p.role, Object.keys(p.devs).map(k => p.devs[k]).join(' | '), Object.keys(p.days).length, Math.round(p.secs / 60), p.sess, p.last, Object.keys(p.att.days).length, Math.round(p.att.mins / 6) / 10, p.pf ? p.pf.done : '', p.pf ? p.pf.planned : '', p.pf && p.pf.n ? Math.round(p.pf.sum / p.pf.n) : '', p.req.n, topPages(p)]));
  const b = new Blob([out.map(x => x.map(q).join(',')).join('\r\n')], { type: 'text/csv' }), a = document.createElement('a');
  a.href = URL.createObjectURL(b); a.download = 'S2S_staff_activity_' + r.from + '_' + r.to + '.csv'; a.click(); say('Activity report exported ✓', 'ti-download');
};
window.s2sActPrint = function () {
  const rows = visible(), r = range(); if (!rows.length) { say('Nothing to print', 'ti-alert-circle'); return; }
  const t = totals(rows);
  const body = '<div class="s2s-page">' + s2sHead('Staff Activity Report') + '<div style="text-align:center;font-weight:700;font-size:12.5px;margin:-6px 0 4px">' + esc(r.label.toUpperCase()) + (R.dept ? ' - ' + esc(R.dept.toUpperCase()) : '') + '</div>' +
    '<div style="text-align:center;font-size:10px;color:#475569;margin-bottom:10px">' + t.active + ' of ' + t.n + ' staff active on the portal · ' + hm(t.secs) + ' in total · ' + t.att + ' clock-in days · tasks done ' + t.done + ' of ' + t.planned + '</div>' +
    '<table style="font-size:9px"><thead><tr><th>Staff</th><th>Department</th><th>Devices</th><th class="r">Active days</th><th class="r">Time</th><th>Last active</th><th class="r">Clock-in days</th><th class="r">Hours</th><th class="r">Tasks</th><th class="r">Req.</th></tr></thead><tbody>' +
    rows.map(p => '<tr><td>' + esc(p.name) + '</td><td>' + esc(p.dept || '-') + '</td><td>' + esc(Object.keys(p.devs).map(k => p.devs[k]).join('; ') || '-') + '</td><td class="r">' + (Object.keys(p.days).length || '-') + '</td><td class="r">' + (p.secs ? hm(p.secs) : '-') + '</td><td>' + (p.last ? esc(new Date(p.last).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })) : '-') + '</td><td class="r">' + (Object.keys(p.att.days).length || '-') + '</td><td class="r">' + (p.att.mins ? hmin(p.att.mins) : '-') + '</td><td class="r">' + (p.pf ? p.pf.done + '/' + p.pf.planned : '-') + '</td><td class="r">' + (p.req.n || '-') + '</td></tr>').join('') + '</tbody></table></div>';
  try { s2sPrintWindow('S2S staff activity ' + r.label, body); } catch (e) { say('Printing is not ready. Reload the page.', 'ti-alert-circle'); }
};

/* ── the page and its menu entry ── */
function injectUI() {
  const content = document.querySelector('.content'); if (!content) return;
  if (!$('pg-activity')) { const pg = document.createElement('div'); pg.id = 'pg-activity'; pg.className = 'page'; pg.innerHTML = '<div id="act-root"></div>'; content.appendChild(pg); }
  const mk = (cls, click) => { const b = document.createElement('div'); b.className = 'sbi act-only'; b.style.display = 'none'; b.setAttribute('onclick', click); b.innerHTML = '<i class="ti ti-activity"></i>Staff Activity <span class="sbb" id="act-badge" style="display:none">new</span>'; return b; };
  const ref = document.querySelector('.sidebar .sbi[onclick*="nav(\'reports\'"]');
  if (ref && !document.querySelector('.sidebar .act-only')) ref.parentNode.insertBefore(mk('', "nav('activity',this)"), ref);
  const dr = document.querySelector('#mob-drawer .sbi[onclick*="reports"]');
  if (dr && !document.querySelector('#mob-drawer .act-only')) { const b = mk('', "nav('activity');closeDrawer()"); b.querySelector('.sbb').remove(); dr.parentNode.insertBefore(b, dr); }
}
function applyNav() { const show = isAdminNow(); [].forEach.call(document.querySelectorAll('.act-only'), e => { e.style.display = show ? '' : 'none'; }); }
window.nav = nav = (function (prev) { return function (id) { const r = prev.apply(this, arguments); if (id === 'activity') { injectUI(); const b = $('act-badge'); if (b) b.style.display = 'none'; R.rows = null; load(); } return r; }; })(window.nav);

/* ── a report for the last day, week and month is announced to admins as it completes ── */
function announce() {
  if (!isAdminNow()) return;
  const t = today(), seen = kv.get('s2s_act_seen', {}), items = [];
  const y = addDays(t, -1), lw = addDays(monday(t), -7), a = t.slice(0, 7).split('-'), lm = K(Date.UTC(+a[0], +a[1] - 2, 1));
  [['d', y, 'yesterday'], ['w', lw, 'last week'], ['m', lm, 'last month']].forEach(x => { if (seen[x[0]] !== x[1]) items.push(x); });
  if (!items.length) return;
  items.forEach(x => { seen[x[0]] = x[1]; }); kv.set('s2s_act_seen', seen);
  const b = $('act-badge'); if (b) b.style.display = '';
  say('The staff activity report for ' + items.map(x => x[2]).join(', ') + ' is ready. Staff Activity in the menu.', 'ti-activity');
}

const _launch = window.launch;
window.launch = launch = function () {
  const r = _launch.apply(this, arguments);
  setTimeout(() => { try { injectUI(); applyNav(); notice(); schedule(); announce(); } catch (e) { } }, 2500);
  return r;
};
setInterval(() => { try { if (inApp()) { injectUI(); applyNav(); } } catch (e) { } }, 4000);
window.s2sActivityPush = push;
