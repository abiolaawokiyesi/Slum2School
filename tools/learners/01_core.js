/* ═══════════════════════════════════════════════════════════════════════════
   S2S Learner Records · core
   Data store (IndexedDB, works offline) · cloud sync · access control · calendar
   · grading · attendance index · tracing engine
   ═══════════════════════════════════════════════════════════════════════════ */
const LR = window.S2S_LR = {};
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const lc = s => String(s == null ? '' : s).trim().toLowerCase();
const p2 = n => String(n).padStart(2, '0');
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/* ── dates: plain yyyy-mm-dd keys ── */
const dkey = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
const today = () => dkey(new Date());
const U = k => { const a = k.split('-'); return Date.UTC(+a[0], +a[1] - 1, +a[2]); };
const K = ms => { const d = new Date(ms); return d.getUTCFullYear() + '-' + p2(d.getUTCMonth() + 1) + '-' + p2(d.getUTCDate()); };
const addDays = (k, n) => K(U(k) + n * 864e5);
const dow = k => (new Date(U(k)).getUTCDay() + 6) % 7;            // Monday = 0
const monday = k => addDays(k, -dow(k));
const diff = (a, b) => Math.round((U(b) - U(a)) / 864e5);
const addMonths = (k, n) => { const a = k.split('-'); const d = new Date(Date.UTC(+a[0], +a[1] - 1 + n, 1)); const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate(); return K(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), Math.min(+a[2], last))); };
const nice = k => { if (!k) return '-'; const a = String(k).slice(0, 10).split('-'); return (+a[2]) + ' ' + MON[+a[1] - 1].slice(0, 3) + ' ' + a[0]; };
const shortD = k => { if (!k) return '-'; const a = k.split('-'); return (+a[2]) + ' ' + MON[+a[1] - 1].slice(0, 3); };
const ymOf = k => k.slice(0, 7);
const monthLabel = ym => MON[+ym.slice(5, 7) - 1] + ' ' + ym.slice(0, 4);
const monthEnd = ym => { const a = ym.split('-'); return K(Date.UTC(+a[0], +a[1], 0)); };
const ageOn = (dob, on) => { if (!dob) return ''; const a = dob.split('-'), b = (on || today()).split('-'); let y = +b[0] - +a[0]; if (+b[1] < +a[1] || (+b[1] === +a[1] && +b[2] < +a[2])) y--; return y; };
const nowHM = () => { const d = new Date(); return p2(d.getHours()) + ':' + p2(d.getMinutes()); };

/* ── who is signed in ── */
const me = () => (typeof CU !== 'undefined' && CU) ? lc(CU.email) : '';
const meName = () => (typeof CU !== 'undefined' && CU) ? ((CU.firstName || '') + ' ' + (CU.lastName || '')).trim() : '';

/* ═════════════ data store ═════════════ */
const COLS = ['learners', 'classes', 'att', 'scores', 'checks', 'subs', 'cases', 'hh', 'leaver', 'audit', 'access', 'cfg'];
const mem = {}; COLS.forEach(c => { mem[c] = new Map(); });
let idb = null, ready = false, ver = 0, memoryOnly = false, syncingIn = false;
const readyCbs = [];
const onReady = f => ready ? f() : readyCbs.push(f);
function openIDB() { return new Promise((res, rej) => { const r = indexedDB.open('s2s_learners', 1); r.onupgradeneeded = () => { r.result.createObjectStore('d', { keyPath: 'k' }); }; r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
async function loadAll() {
  try {
    idb = await openIDB();
    const all = await new Promise((res, rej) => { const q = idb.transaction('d').objectStore('d').getAll(); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
    all.forEach(r => { if (mem[r.c]) mem[r.c].set(r.id, r); });
  } catch (e) { idb = null; memoryOnly = true; console.warn('Learner store is memory-only on this browser', e); }
  ready = true; ver++; readyCbs.splice(0).forEach(f => { try { f(); } catch (e) { console.warn(e); } });
}
function idbWrite(rec) { if (!idb) return; try { idb.transaction('d', 'readwrite').objectStore('d').put(rec); } catch (e) { } }
function put(col, id, doc) {
  if (access().level === 'viewer' && col !== 'audit') { try { toast('View only. You cannot change records.', 'ti-eye'); } catch (e) { } return doc; }
  if (col === 'scores' && !access().scores && !syncingIn) { try { toast('Score entry: Head teacher or Education Manager only.', 'ti-lock'); } catch (e) { } return doc; }
  if (col === 'access' && !access().super && !syncingIn) { try { toast('Only the Super Admin gives access.', 'ti-lock'); } catch (e) { } return doc; }
  const rec = { k: col + '|' + id, c: col, id: id, doc: doc, u: new Date().toISOString(), by: me(), dirty: 1, del: 0 };
  mem[col].set(id, rec); idbWrite(rec); ver++; schedulePush(); return doc;
}
function remove(col, id) { const r = mem[col].get(id); if (!r) return; if (access().level === 'viewer') return; r.del = 1; r.dirty = 1; r.u = new Date().toISOString(); r.by = me(); idbWrite(r); ver++; schedulePush(); }
const get = (col, id) => { const r = mem[col].get(id); return r && !r.del ? r.doc : null; };
const list = col => { const o = []; mem[col].forEach(r => { if (!r.del) o.push(r.doc); }); return o; };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/* ═════════════ cloud sync (optional; the module works fully offline) ═════════════ */
const cloud = () => { try { return !!(navigator.onLine !== false && typeof SB_READY !== 'undefined' && SB_READY && SB && CU); } catch (e) { return false; } };
let pushTimer = null, syncing = false, lastErr = '', rejected = 0, lastSync = null;
function schedulePush() { clearTimeout(pushTimer); pushTimer = setTimeout(sync, 2500); }
async function pushDirty() {
  const dirty = []; COLS.forEach(c => mem[c].forEach(r => { if (r.dirty && !r.rej) dirty.push(r); }));
  const mk = r => ({ col: r.c, id: r.id, doc: r.doc, deleted: !!r.del, client_at: r.u, updated_by: r.by });
  const clean = (r, u) => { if (r.u === u) { r.dirty = 0; idbWrite(r); } };
  for (let i = 0; i < dirty.length; i += 150) {
    const part = dirty.slice(i, i + 150), snap = part.map(r => r.u);
    const q = await SB.from('learner_docs').upsert(part.map(mk), { onConflict: 'col,id' });
    if (!q.error) { part.forEach((r, j) => clean(r, snap[j])); continue; }
    if (/relation .* does not exist|learner_docs/i.test(q.error.message || '') && !/policy|permission/i.test(q.error.message || '')) { lastErr = 'Cloud table missing. Run file 13.'; throw q.error; }
    for (let j = 0; j < part.length; j++) {               // one bad row must not block the others
      const r = part[j], one = await SB.from('learner_docs').upsert([mk(r)], { onConflict: 'col,id' });
      if (!one.error) clean(r, snap[j]);
      else if (/row-level security|permission|42501/i.test(one.error.message || '') || one.error.code === '42501') { r.rej = 1; r.dirty = 0; rejected++; idbWrite(r); }
      else { lastErr = one.error.message; throw one.error; }
    }
  }
}
async function pullNew() {
  let since = '1970-01-01T00:00:00Z'; try { since = localStorage.getItem('s2s_lr_pull') || since; } catch (e) { }
  let n = 0, max = since;
  for (; ;) {
    const q = await SB.from('learner_docs').select('col,id,doc,client_at,updated_at,updated_by,deleted').gt('updated_at', since).order('updated_at', { ascending: true }).limit(1000);
    if (q.error) { lastErr = q.error.message; throw q.error; }
    const rows = q.data || []; if (!rows.length) break;
    rows.forEach(x => {
      if (!mem[x.col]) return;
      const cur = mem[x.col].get(x.id);
      if (cur && cur.dirty && cur.u > x.client_at) return;          // newer local edit wins
      const rec = { k: x.col + '|' + x.id, c: x.col, id: x.id, doc: x.doc, u: x.client_at, by: x.updated_by, dirty: 0, del: x.deleted ? 1 : 0 };
      mem[x.col].set(x.id, rec); idbWrite(rec); n++;
    });
    since = rows[rows.length - 1].updated_at; max = since;
    if (rows.length < 1000) break;
  }
  try { localStorage.setItem('s2s_lr_pull', max); } catch (e) { }
  if (n) { ver++; LR.changed && LR.changed(); }
}
async function sync() {
  if (syncing || !cloud() || !ready) return;
  syncing = true; lastErr = '';
  try { await pushDirty(); await pullNew(); lastSync = new Date(); } catch (e) { if (!lastErr) lastErr = String((e && e.message) || e); }
  finally { syncing = false; LR.syncBadge && LR.syncBadge(); }
}
LR.sync = sync;
LR.syncState = () => {
  let dirty = 0; COLS.forEach(c => mem[c].forEach(r => { if (r.dirty && !r.rej) dirty++; }));
  return { dirty: dirty, err: lastErr, cloud: cloud(), last: lastSync, memoryOnly: memoryOnly, rejected: rejected };
};
window.addEventListener('online', () => setTimeout(sync, 1500));
setInterval(() => { if (document.visibilityState === 'visible' && access().level) sync(); }, 120000);

/* ═════════════ constants: levels, defaults ═════════════ */
const LEVELS = [
  { k: 'EC', n: 'Early Class' },
  { k: 'P1', n: 'Primary 1' }, { k: 'P2', n: 'Primary 2' }, { k: 'P3', n: 'Primary 3' }, { k: 'P4', n: 'Primary 4' }, { k: 'P5', n: 'Primary 5' }, { k: 'P6', n: 'Primary 6' },
  { k: 'JSS1', n: 'JSS 1' }, { k: 'JSS2', n: 'JSS 2' }, { k: 'JSS3', n: 'JSS 3' },
  { k: 'SSS1', n: 'SSS 1' }, { k: 'SSS2', n: 'SSS 2' }, { k: 'SSS3', n: 'SSS 3' }
];
const lvIdx = k => LEVELS.findIndex(l => l.k === k);
const lvName = k => (LEVELS[lvIdx(k)] || { n: k }).n;
const nextLevel = k => LEVELS[lvIdx(k) + 1] ? LEVELS[lvIdx(k) + 1].k : null;
const DEF_SUBJ = {
  EC: ['Numeracy', 'Literacy', 'Phonics', 'Social Habits', 'Health Habits', 'Creative Arts', 'Rhymes and Songs'],
  PRI: ['English Language', 'Mathematics', 'Basic Science and Technology', 'Social Studies', 'Civic Education', 'Religious Studies', 'Computer Studies', 'Cultural and Creative Arts', 'Physical and Health Education', 'Nigerian Language'],
  JSS: ['English Language', 'Mathematics', 'Basic Science', 'Basic Technology', 'Social Studies', 'Civic Education', 'Business Studies', 'Computer Studies', 'Religious Studies', 'Agricultural Science', 'Home Economics', 'Cultural and Creative Arts', 'Physical and Health Education', 'French', 'Nigerian Language'],
  SSS: ['English Language', 'Mathematics', 'Civic Education', 'Biology', 'Chemistry', 'Physics', 'Economics', 'Government', 'Literature in English', 'Further Mathematics', 'Geography', 'Financial Accounting', 'Commerce', 'Computer Studies', 'Agricultural Science', 'Data Processing']
};
const defSubjects = k => k === 'EC' ? DEF_SUBJ.EC : /^P/.test(k) ? DEF_SUBJ.PRI : /^JSS/.test(k) ? DEF_SUBJ.JSS : DEF_SUBJ.SSS;
const DEF_BANDS = [
  { min: 75, grade: 'A', remark: 'Excellent', level: 'Advanced' },
  { min: 65, grade: 'B', remark: 'Very good', level: 'Proficient' },
  { min: 55, grade: 'C', remark: 'Good', level: 'Competent' },
  { min: 45, grade: 'D', remark: 'Fair', level: 'Developing' },
  { min: 40, grade: 'E', remark: 'Weak pass', level: 'Basic' },
  { min: 0, grade: 'F', remark: 'Fail', level: 'Beginning, needs support' }
];
const STATUSES = ['Active', 'Graduated', 'Transferred out', 'Withdrawn', 'Deceased', 'Unaccounted For'];
const EXIT_TYPES = ['Graduated', 'Transferred out', 'Withdrawn', 'Deceased'];
const ABS_CODES = { P: 'Present', L: 'Late', A: 'Absent', E: 'Excused' };

function defCalendar() {
  const t = new Date(); const y = t.getMonth() >= 8 ? t.getFullYear() : t.getFullYear() - 1;
  return { session: y + '/' + (y + 1), terms: [{ n: 1, start: y + '-09-14', end: y + '-12-18' }, { n: 2, start: (y + 1) + '-01-11', end: (y + 1) + '-04-02' }, { n: 3, start: (y + 1) + '-04-26', end: (y + 1) + '-07-23' }], holidays: [] };
}
function CFG() {
  const c = get('cfg', 'main') || {};
  return Object.assign({ bands: DEF_BANDS, subjects: {}, passMark: 40, caEach: 10, examMax: 60, traceDays: 5, calendar: defCalendar(), procApproved: null }, c);
}
const saveCfg = patch => put('cfg', 'main', Object.assign({}, get('cfg', 'main') || {}, patch));
const subjectsFor = lv => { const s = CFG().subjects[lv]; return (s && s.length) ? s : defSubjects(lv); };

/* ═════════════ calendar ═════════════ */
const isHoliday = k => (CFG().calendar.holidays || []).indexOf(k) >= 0;
const termOfDate = k => { const t = CFG().calendar.terms.find(t => k >= t.start && k <= t.end); return t ? t.n : null; };
const isSchoolDay = k => dow(k) < 5 && !isHoliday(k) && termOfDate(k) != null;
function currentTerm() {
  const c = CFG().calendar, t = today();
  let hit = c.terms.find(x => t >= x.start && t <= x.end);
  if (!hit) { const started = c.terms.filter(x => t >= x.start); hit = started.length ? started[started.length - 1] : c.terms[0]; }
  return { session: c.session, term: hit ? hit.n : 1 };
}
const schoolDays = (from, to) => { const o = []; for (let k = from; k <= to; k = addDays(k, 1)) if (isSchoolDay(k)) o.push(k); return o; };
const termRange = (n) => { const t = CFG().calendar.terms.find(x => x.n === +n); return t || null; };
const sessionEnd = () => { const t = CFG().calendar.terms; return t.length ? t[t.length - 1].end : today(); };

/* ═════════════ unique learner identifier ═════════════ */
const A32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
function chk(s) { let v = 0; for (const c of s) v = (v * 31 + A32.indexOf(c)) % 32; return A32[v]; }
function newLearnerId(year) {
  let id;
  do {
    const r = new Uint8Array(6); (window.crypto || window.msCrypto).getRandomValues(r);
    let body = ''; r.forEach(b => { body += A32[b % 32]; });
    id = 'S2S-' + String(year || new Date().getFullYear()).slice(-2) + '-' + body + chk(body);
  } while (get('learners', id));
  return id;
}
const idValid = id => { const m = /^S2S-(\d\d)-([0-9A-HJKMNP-TV-Z]{6})([0-9A-HJKMNP-TV-Z])$/.exec(String(id || '')); return !!m && chk(m[2]) === m[3]; };

/* ═════════════ access control ═════════════
   Only the Super Admin can give access (Setup > Access). Roles:
   admin   : all classes, manages learners
   head    : Head teacher, all classes, enters scores
   edu     : Education and Innovation Manager, all classes, enters scores
   viewer  : all classes, view only
   teacher : own classes, takes attendance                                          */
let accCache = { ver: -1, key: '', v: null };
function access() {
  const u = (typeof CU !== 'undefined') ? CU : null;
  const key = ver + '|' + (u ? u.email : '');
  if (accCache.key === key) return accCache.v;
  let v = { level: null, classes: [], role: '', super: false, scores: false };
  if (u) {
    const a = get('access', lc(u.email));
    if (u.type === 'superadmin') v = { level: 'admin', classes: [], role: 'super', super: true, scores: true };
    else if (a && (a.role === 'admin' || a.role === 'head' || a.role === 'edu')) v = { level: 'admin', classes: [], role: a.role, super: false, scores: a.role === 'head' || a.role === 'edu' };
    else if (a && a.role === 'viewer') v = { level: 'viewer', classes: [], role: 'viewer', super: false, scores: false };
    else if (a && a.role === 'teacher') v = { level: 'teacher', classes: a.classes || [], role: 'teacher', super: false, scores: false };
  }
  accCache = { ver: ver, key: key, v: v }; return v;
}
const isSuper = () => access().super;
const canScores = () => access().scores;
const isAdmin = () => access().level === 'admin';
const seesAll = () => { const l = access().level; return l === 'admin' || l === 'viewer'; };
const ROLE_NAMES = { admin: 'Records administrator', head: 'Head teacher', edu: 'Education and Innovation Manager', viewer: 'View only', teacher: 'Teacher' };
const canClass = id => { const a = access(); return a.level === 'admin' || a.level === 'viewer' || (a.level === 'teacher' && a.classes.indexOf(id) >= 0); };
const classes = () => list('classes').filter(c => !c.archived).sort((a, b) => lvIdx(a.level) - lvIdx(b.level) || String(a.name).localeCompare(b.name));
const myClasses = () => classes().filter(c => canClass(c.id));
const cls = id => get('classes', id);
const className = id => { const c = cls(id); return c ? c.name : '(no class)'; };

/* ═════════════ audit ═════════════ */
function audit(action, target, detail) {
  const id = Date.now() + '-' + Math.random().toString(36).slice(2, 6);
  put('audit', id, { id: id, t: new Date().toISOString(), by: me(), name: meName(), action: action, target: target || '', detail: detail || '' });
}

/* ═════════════ learners ═════════════ */
const fullName = l => ((l.first || '') + ' ' + (l.middle ? l.middle + ' ' : '') + (l.last || '')).replace(/\s+/g, ' ').trim();
const nameKey = l => (lc(l.last) + ' ' + lc(l.first));
const allLearners = () => list('learners');
const learner = id => get('learners', id);
const isActive = l => l.status === 'Active';
const rosterOf = classId => allLearners().filter(l => l.classId === classId && isActive(l)).sort((a, b) => nameKey(a).localeCompare(nameKey(b)));
const visibleLearners = () => { const a = access(); if (a.level === 'admin' || a.level === 'viewer') return allLearners(); if (a.level === 'teacher') return allLearners().filter(l => a.classes.indexOf(l.classId) >= 0 || (!isActive(l) && l.lastClassId && a.classes.indexOf(l.lastClassId) >= 0)); return []; };
function logEvent(l, type, detail) { l.history = (l.history || []).concat([{ t: new Date().toISOString(), d: today(), type: type, detail: detail || '', by: meName() }]); }
function saveLearner(l, auditAction) { l.updatedAt = new Date().toISOString(); l.updatedBy = me(); put('learners', l.id, l); if (auditAction) audit(auditAction, l.id, fullName(l)); return l; }

/* ═════════════ attendance ═════════════ */
const attId = (classId, date) => classId + '|' + date;
const attDoc = (classId, date) => get('att', attId(classId, date));
let attIdx = { ver: -1, byL: new Map() };
function buildAttIndex() {
  if (attIdx.ver === ver) return attIdx;
  const by = new Map();
  list('att').forEach(d => {
    (d.r || []).forEach(id => {
      const code = (d.x && d.x[id]) || 'P';
      let a = by.get(id); if (!a) { a = []; by.set(id, a); }
      a.push([d.date, code]);
    });
  });
  by.forEach(a => a.sort((x, y) => x[0] < y[0] ? -1 : 1));
  attIdx = { ver: ver, byL: by }; return attIdx;
}
function lastSeen(id) {
  const a = buildAttIndex().byL.get(id) || []; let best = null;
  for (let i = a.length - 1; i >= 0; i--) { if (a[i][1] === 'P' || a[i][1] === 'L') { best = a[i][0]; break; } }
  // a verification or roll call "seen" also counts as the learner being accounted for
  list('checks').forEach(c => { if (c.learnerId === id && c.seen && c.date && (!best || c.date > best)) best = c.date; });
  list('cases').forEach(c => { if (c.learnerId === id && c.outcome && c.outcome.seenOn && (!best || c.outcome.seenOn > best)) best = c.outcome.seenOn; });
  return best;
}
/* trailing run of absences, newest first */
function absStreak(id) {
  const a = buildAttIndex().byL.get(id) || []; let n = 0, unexcused = 0, first = null;
  for (let i = a.length - 1; i >= 0; i--) {
    const c = a[i][1]; if (c === 'P' || c === 'L') break;
    n++; if (c === 'A') unexcused++; first = a[i][0];
  }
  return { n: n, unexcused: unexcused, first: first };
}
function attStats(id, from, to) {
  const a = buildAttIndex().byL.get(id) || []; let P = 0, L = 0, A = 0, E = 0;
  a.forEach(x => { if (x[0] >= from && x[0] <= to) { if (x[1] === 'P') P++; else if (x[1] === 'L') L++; else if (x[1] === 'A') A++; else E++; } });
  const tot = P + L + A + E; return { P: P, L: L, A: A, E: E, tot: tot, pct: tot ? Math.round((P + L) / tot * 100) : null };
}
const classAttStats = (classId, from, to) => {
  let P = 0, L = 0, A = 0, E = 0, days = 0;
  list('att').forEach(d => { if (d.classId === classId && d.date >= from && d.date <= to) { days++; (d.r || []).forEach(id => { const c = (d.x && d.x[id]) || 'P'; if (c === 'P') P++; else if (c === 'L') L++; else if (c === 'A') A++; else E++; }); } });
  const tot = P + L + A + E; return { P: P, L: L, A: A, E: E, tot: tot, days: days, pct: tot ? Math.round((P + L) / tot * 100) : null };
};

/* ═════════════ scores and grading ═════════════ */
/* a score record = one learner, one session, term and period (M mid-term, E end of term).
   s[subject] = [CA1, CA2, CA3, CA4, Exam]. CA is 4 x caEach (default 10), exam is examMax (default 60). */
const PERIODS = { M: 'Mid-term', E: 'End of term' };
const COMPS = ['CA1', 'CA2', 'CA3', 'CA4', 'Exam'];
const compMax = i => i < 4 ? CFG().caEach : CFG().examMax;
const scId = (session, term, per, id) => session + '|' + term + '|' + per + '|' + id;
const scoreRec = (session, term, per, id) => get('scores', scId(session, term, per, id));
const num = v => { if (v === '' || v == null) return null; const n = parseFloat(v); return isFinite(n) ? n : null; };
const r1 = n => Math.round(n * 10) / 10;
function bandFor(avg) {
  if (avg == null) return null;
  const b = CFG().bands.slice().sort((a, c) => c.min - a.min);
  return b.find(x => avg >= x.min) || b[b.length - 1];
}
function calcRec(rec, subjects) {
  const subs = {}; let sum = 0, n = 0;
  (subjects || Object.keys(rec.s || {})).forEach(sub => {
    const v = rec.s && rec.s[sub]; if (!v) return;
    let raw = 0, max = 0, any = false;
    for (let i = 0; i < 5; i++) { const x = num(v[i]); if (x != null) { raw += x; max += compMax(i); any = true; } }
    if (!any) return;
    const pct = max ? r1(raw / max * 100) : 0;           // mid-term (CA only) is scored out of what has been marked
    subs[sub] = { c: v.slice(0, 5), raw: raw, max: max, tot: r1(raw), pct: pct, band: bandFor(pct) };
    sum += pct; n++;
  });
  const avg = n ? r1(sum / n) : null;
  return { subs: subs, n: n, total: sum, avg: avg, band: bandFor(avg) };
}
function classBroadsheet(classId, session, term, per) {
  const c = cls(classId); const subjects = subjectsFor(c ? c.level : 'P1');
  const rows = rosterOf(classId).map(l => {
    const rec = scoreRec(session, term, per || 'E', l.id) || { s: {} };
    return { l: l, rec: rec, calc: calcRec(rec, subjects) };
  });
  const sorted = rows.filter(r => r.calc.avg != null).sort((a, b) => b.calc.avg - a.calc.avg);
  sorted.forEach((r, i) => { r.pos = (i > 0 && r.calc.avg === sorted[i - 1].calc.avg) ? sorted[i - 1].pos : i + 1; });
  return { subjects: subjects, rows: rows, ranked: sorted.length };
}
const ordinal = n => { if (n == null) return '-'; const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); };
const termKey = (session, term, per) => session + '#' + term + '#' + (per === 'M' ? 1 : 2);
const periodLabel = (term, per) => 'T' + term + ' ' + (per === 'M' ? 'mid' : 'end');
/* every score record a learner has, oldest first */
function learnerTerms(id) {
  const o = [];
  list('scores').forEach(r => { if (r.learnerId === id) o.push(r); });
  return o.sort((a, b) => termKey(a.session, a.term, a.per) < termKey(b.session, b.term, b.per) ? -1 : 1);
}
function prevSession(s) { const a = s.split('/'); return (+a[0] - 1) + '/' + (+a[1] - 1); }
function baselineFor(id, session, term, per, mode) {
  const all = learnerTerms(id), cur = termKey(session, term, per);
  if (mode === 'lastyear') return all.find(r => r.session === prevSession(session) && r.term === term && r.per === per) || null;
  const before = all.filter(r => termKey(r.session, r.term, r.per) < cur);
  return before.length ? before[before.length - 1] : null;
}

/* ═════════════ checks, returns, household, leavers ═════════════ */
const subId = (kind, period, classId) => kind + '|' + period + '|' + classId;
const getSub = (kind, period, classId) => get('subs', subId(kind, period, classId));
const chkId = (kind, period, learnerId) => kind + '|' + period + '|' + learnerId;
const getChk = (kind, period, learnerId) => get('checks', chkId(kind, period, learnerId));
const termPeriod = (session, term) => session + '|T' + term;
const hhOf = (session, id) => get('hh', session + '|' + id);
const leaverOf = (m, id) => get('leaver', m + '|' + id);
function leaverDue(l) {
  if (isActive(l) || !l.exitDate || l.status === 'Deceased') return [];
  return [6, 12].map(m => ({ m: m, due: addMonths(l.exitDate, m), done: leaverOf(m, l.id) }));
}

/* ═════════════ the 30-day tracing protocol ═════════════ */
const TRACE_STEPS = [
  { n: 1, day: 2, t: 'Phone the parent or guardian', d: 'Call every number on file. Note who answered and what they said.' },
  { n: 2, day: 5, t: 'Second call and alternative contact', d: 'Call again at another time. Try the alternative contact.' },
  { n: 3, day: 7, t: 'Home visit', d: 'Two people visit together. Note who you met. Safeguarding concerns go to the Safeguarding Lead the same day.' },
  { n: 4, day: 14, t: 'Community and school enquiries', d: 'Ask neighbours, the community leader and nearby schools. Check for a move or transfer.' },
  { n: 5, day: 21, t: 'Escalate to the Education Manager', d: 'Report in writing to the Education Manager and Safeguarding Focal Person.' },
  { n: 6, day: 30, t: 'Decision at day 30', d: 'Record the outcome: located, or unaccounted for. Report unaccounted learners to the ED.' }
];
const caseId = (learnerId, start) => 'TC-' + learnerId + '-' + start;
const openCases = () => list('cases').filter(c => c.status === 'Open');
const caseOpenFor = id => list('cases').find(c => c.learnerId === id && c.status === 'Open');
const caseDay = c => diff(c.start, today());
function openCase(l, start, trigger, note) {
  const id = caseId(l.id, start);
  if (get('cases', id)) return get('cases', id);
  const doc = { id: id, learnerId: l.id, classId: l.classId, start: start, openedAt: new Date().toISOString(), openedBy: me(), trigger: trigger, note: note || '', status: 'Open', steps: {}, outcome: null };
  put('cases', id, doc); audit('Opened tracing case', l.id, trigger + ' from ' + start); return doc;
}
function closeCase(c, status, outcome) {
  c.status = status; c.outcome = outcome || null; c.closedAt = new Date().toISOString(); c.closedBy = me();
  put('cases', c.id, c);
  const l = learner(c.learnerId);
  if (l) {
    if (status === 'Unaccounted') { if (l.status !== 'Unaccounted For') { l.prevStatus = l.status; l.status = 'Unaccounted For'; l.statusDate = today(); logEvent(l, 'Unaccounted for', 'Day 30 tracing closed without finding the learner'); saveLearner(l, 'Marked unaccounted for'); } }
    else if (l.status === 'Unaccounted For') { l.status = l.prevStatus || 'Active'; l.statusDate = today(); logEvent(l, 'Located', (outcome && outcome.type) || 'Located'); saveLearner(l, 'Learner located'); }
  }
  audit('Closed tracing case', c.learnerId, status);
}
/* learners who have missed enough school days in a row that tracing must start; never writes unless asked */
function tracingWatch() {
  const trig = CFG().traceDays || 5, out = [];
  visibleLearners().forEach(l => {
    if (!isActive(l) || caseOpenFor(l.id)) return;
    const s = absStreak(l.id);
    if (s.n && (s.unexcused >= trig || s.n >= trig * 3)) out.push({ l: l, streak: s, start: s.first, trigger: 'attendance' });
    else if (s.n >= 2) out.push({ l: l, streak: s, start: s.first, trigger: 'watch', soft: true });
  });
  return out;
}
function scanTracing(create) {
  let made = 0, auto = 0;
  if (create) tracingWatch().forEach(w => { if (!w.soft) { openCase(w.l, w.start, 'attendance', w.streak.unexcused + ' unexplained absences in a row'); made++; } });
  openCases().forEach(c => {
    if (!canClass(c.classId)) return;
    const l = learner(c.learnerId); if (!l) return;
    if (!isActive(l)) { return; }
    const ls = lastSeen(l.id);
    if (ls && ls >= c.start) c.back = ls; else delete c.back;
    if (caseDay(c) > 30 && !c.back && create) { closeCase(c, 'Unaccounted', { type: 'Unaccounted for', date: today(), note: 'Not found within 30 days.' }); auto++; }
  });
  return { made: made, auto: auto };
}

/* ═════════════ annual accountability check ═════════════ */
function annualCheck(session) {
  const range = termRange(3) || { start: addDays(today(), -60), end: today() };
  const from = addDays(today() < range.end ? today() : range.end, -30), to = today();
  const out = [];
  visibleLearners().filter(isActive).forEach(l => {
    const seen = lastSeen(l.id), recent = !!seen && seen >= from && seen <= to;
    const roll = [1, 2, 3].some(t => { const c = getChk('roll', termPeriod(session, t), l.id); return c && c.seen; });
    const hh = !!hhOf(session, l.id);
    const state = (recent || roll) ? (hh ? 'Accounted' : 'Partly') : 'Not accounted';
    out.push({ l: l, seen: seen, recent: recent, roll: roll, hh: hh, state: state });
  });
  return out;
}

/* ═════════════ what is due: the single list the dashboard is built from ═════════════ */
function tasks() {
  const t = today(), out = [], my = myClasses(), ct = currentTerm();
  const add = (o) => out.push(o);
  my.forEach(c => {
    const ros = rosterOf(c.id); if (!ros.length) return;
    // daily register
    if (isSchoolDay(t) && !attDoc(c.id, t)) add({ kind: 'att', classId: c.id, title: 'Today\'s register not taken', due: t, sev: 'due', tab: 'att' });
    const miss = schoolDays(addDays(t, -14), addDays(t, -1)).filter(d => !attDoc(c.id, d));
    if (miss.length) add({ kind: 'att', classId: c.id, title: miss.length + ' school day' + (miss.length === 1 ? '' : 's') + ' without a register (last 2 weeks)', due: miss[0], sev: 'overdue', tab: 'att' });
    // weekly return for last full week
    const wk = addDays(monday(t), -7), wkSub = getSub('wk', wk, c.id);
    if (schoolDays(wk, addDays(wk, 4)).length && (!wkSub || wkSub.status === 'Returned')) add({ kind: 'wk', classId: c.id, title: 'Weekly return for ' + shortD(wk) + ' to ' + shortD(addDays(wk, 4)) + (wkSub ? ' was returned for correction' : ' not submitted'), due: addDays(wk, 7), sev: t > addDays(wk, 8) ? 'overdue' : 'due', tab: 'att' });
    else if (wkSub && wkSub.status === 'Submitted' && isAdmin()) add({ kind: 'wk', classId: c.id, title: 'Weekly return for ' + shortD(wk) + ' waiting for you to accept', due: addDays(wk, 9), sev: 'info', tab: 'att' });
    // monthly verification
    const ym = ymOf(t), pm = ymOf(addMonths(t.slice(0, 7) + '-01', -1));
    [pm, ym].forEach(m => { const s = getSub('ver', m, c.id); if (!s || s.status === 'Returned') { const due = m === ym ? monthEnd(m) : addDays(monthEnd(m), 5); if (m === ym || t > due || true) add({ kind: 'ver', classId: c.id, title: 'Monthly learner verification for ' + monthLabel(m) + ' not submitted', due: due, sev: t > due ? 'overdue' : 'due', tab: 'checks', sub: 'ver' }); } });
    // termly roll call
    const rp = termPeriod(ct.session, ct.term), tr = termRange(ct.term), rs = getSub('roll', rp, c.id);
    if (tr && !rs && t >= tr.start) add({ kind: 'roll', classId: c.id, title: 'Term ' + ct.term + ' roll call not submitted', due: tr.end, sev: t > tr.end ? 'overdue' : 'due', tab: 'checks', sub: 'roll' });
    // household updates
    const need = ros.filter(l => !hhOf(ct.session, l.id)).length;
    if (need) { const left = diff(t, sessionEnd()); add({ kind: 'hh', classId: c.id, title: need + ' household update' + (need === 1 ? '' : 's') + ' outstanding this session', due: sessionEnd(), sev: left < 0 ? 'overdue' : left < 45 ? 'due' : 'info', tab: 'checks', sub: 'hh' }); }
  });
  // leaver follow-up
  visibleLearners().forEach(l => leaverDue(l).forEach(d => { if (!d.done) { const left = diff(t, d.due); if (left <= 30) add({ kind: 'leaver', learnerId: l.id, classId: l.lastClassId || l.classId, title: d.m + '-month follow-up: ' + fullName(l), due: d.due, sev: left < 0 ? 'overdue' : 'due', tab: 'checks', sub: 'leaver' }); } }));
  // tracing
  openCases().forEach(c => {
    if (!canClass(c.classId)) return; const l = learner(c.learnerId); const day = caseDay(c);
    const late = TRACE_STEPS.filter(s => s.day <= day && !(c.steps && c.steps['s' + s.n] && c.steps['s' + s.n].done));
    if (late.length) add({ kind: 'trace', learnerId: c.learnerId, classId: c.classId, title: 'Tracing day ' + day + ': ' + (l ? fullName(l) : c.learnerId) + ' needs "' + late[0].t + '"', due: addDays(c.start, late[0].day), sev: 'overdue', tab: 'trace' });
  });
  tracingWatch().forEach(w => { if (!w.soft) add({ kind: 'trace', learnerId: w.l.id, classId: w.l.classId, title: fullName(w.l) + ' has been absent ' + w.streak.n + ' school days in a row', due: today(), sev: 'overdue', tab: 'trace' }); });
  const order = { overdue: 0, due: 1, info: 2 };
  return out.sort((a, b) => order[a.sev] - order[b.sev] || (a.due < b.due ? -1 : 1));
}

Object.assign(LR, { get, put, list, remove, audit, access, isAdmin, canClass, classes, myClasses, learner, rosterOf, visibleLearners, CFG, saveCfg, tasks, scanTracing, annualCheck, newLearnerId, idValid });
