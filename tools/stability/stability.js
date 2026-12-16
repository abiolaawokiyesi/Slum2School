'use strict';
/* ═══════════════════════════════════════════════════════════════════════════
   v6.15 · steadier screens
   1. Nothing sends a signed-in person back to the dashboard on its own.
   2. A new version of the app is applied when the tab is left, not mid-task.
   3. Background refreshes wait while someone is typing, and redraw only when
      the data really changed.
   Loaded last so it wraps everything else. Reads and writes no business data.
   ═══════════════════════════════════════════════════════════════════════════ */
if (window.__s2sStable) return; window.__s2sStable = true;

const $ = id => document.getElementById(id);
const lc = s => String(s == null ? '' : s).trim().toLowerCase();
const pageId = () => { const p = document.querySelector('.page.active'); return p ? String(p.id || '').replace(/^pg-/, '') : ''; };
const inApp = () => { const a = $('app'); return !!(a && a.classList.contains('on')); };

/* ── 1 · a second launch() for the same person keeps them where they are ──
   The portal calls launch() again a few seconds after it opens (when the cloud
   profile arrives) and whenever the profile changes. launch() always ends by
   opening the dashboard, which is what threw people off the page they were on. */
let lastEmail = '', dashOk = false, lastInput = 0;
/* the only way onto the dashboard is the person asking for it (a tap, a click, a key), or a real sign-in */
['pointerdown', 'click', 'keydown', 'touchstart'].forEach(ev => document.addEventListener(ev, () => { lastInput = Date.now(); }, true));
const PKEY = 's2s_last_page';
const _nav0 = window.nav;
const blockedLog = [];
/* the page the person was on before this load, read before anything can overwrite it */
let pageBefore = ''; try { pageBefore = sessionStorage.getItem(PKEY) || ''; } catch (e) { }
window.nav = nav = function (id, el) {
  if (id === 'dashboard' && inApp() && !dashOk && Date.now() - lastInput > 1200) {
    blockedLog.push({ at: new Date().toISOString(), page: pageId() }); if (blockedLog.length > 20) blockedLog.shift();
    return;                                              // something other than the person tried to open the dashboard
  }
  const r = _nav0.apply(this, arguments);
  try { if (id && inApp() && !dashOk) sessionStorage.setItem(PKEY, id); } catch (e) { }
  return r;
};
window.s2sBlockedDashboard = () => blockedLog.slice();

const _launch = window.launch;
window.launch = launch = function (u) {
  const email = lc(u && u.email);
  const already = inApp() && email && email === lastEmail;
  lastEmail = email;
  if (!already) {
    dashOk = true;                                       // a real sign-in opens the dashboard
    let r; try { r = _launch.apply(this, arguments); } finally { dashOk = false; }
    resumePage();
    return r;
  }
  const realNav = window.nav, realToast = window.toast; let soft = true;
  window.nav = nav = function (id) { if (soft && id === 'dashboard') return; return realNav.apply(this, arguments); };
  window.toast = toast = function (m) { if (soft && /^Welcome,/.test(String(m))) return; return realToast.apply(this, arguments); };
  try { return _launch.apply(this, arguments); }
  finally { soft = false; window.nav = nav = realNav; window.toast = toast = realToast; }
};
const _logout = window.logout;
window.logout = logout = function () { lastEmail = ''; try { sessionStorage.removeItem(PKEY); } catch (e) { } return _logout.apply(this, arguments); };

/* a reload (an app update, a pull-to-refresh) brings the person back to the page they were on */
let resumed = false;
function resumePage() {
  if (resumed) return; resumed = true;
  let type = ''; try { type = ((performance.getEntriesByType('navigation') || [])[0] || {}).type || ''; } catch (e) { }
  const id = pageBefore;
  if (type !== 'reload' || !id || id === 'dashboard') return;
  let tries = 0;
  (function go() {
    if (!inApp()) return;
    if (document.getElementById('pg-' + id)) {
      const item = document.querySelector('.sidebar .sbi[onclick*="nav(\'' + id + '\'"]') || null;
      try { window.nav(id, item); } catch (e) { }
    } else if (++tries < 12) setTimeout(go, 500);        // pages added a moment after sign-in (learners, tracker)
  })();
}

/* ── 2 · apply a new version when the tab is left ── */
window.s2sApplyUpdate = function () {
  if (document.hidden || !inApp()) { location.reload(); return; }
  const go = () => { if (document.hidden) { document.removeEventListener('visibilitychange', go); location.reload(); } };
  document.addEventListener('visibilitychange', go);
};

/* ── 3 · quiet background refresh ── */
function busy() {
  const a = document.activeElement;
  if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.closest && a.closest('.content,.modal-overlay,.modal')) return true;
  return [].some.call(document.querySelectorAll('.modal-overlay'), m => !m.classList.contains('dn') && m.offsetParent !== null);
}
const kvGet = k => { try { return DB.kv.get(k); } catch (e) { return null; } };
let liveSig = '', liveTimer = null, tries = 0;
function liveSignature() { try { return JSON.stringify([kvGet('att_records'), kvGet('requisitions'), kvGet('announcements')]); } catch (e) { return String(Date.now()); } }
async function liveRun() {
  if (busy() && tries < 8) { tries++; liveTimer = setTimeout(liveRun, 5000); return; }
  tries = 0;
  try { await sbHydrate(); } catch (e) { }
  const sig = liveSignature(), changed = sig !== liveSig; liveSig = sig;
  const jobs = [() => updateDashAttStatus()];
  if (changed) jobs.push(() => renderAttendanceDashboard(), () => renderRequisition(), () => renderAnnouncements(), () => renderAnnounceBanner());
  jobs.forEach(f => { try { f(); } catch (e) { } });
}
window.sbLiveRefresh = sbLiveRefresh = function () { clearTimeout(liveTimer); tries = 0; liveTimer = setTimeout(liveRun, 1500); };

/* the 45-second and tab-focus refreshes redraw the attendance screens only when something changed */
function calm(name, extra) {
  const orig = window[name]; if (typeof orig !== 'function' || orig.__calm) return;
  let last = null;
  const w = function () {
    let s = null;
    try { s = JSON.stringify([extra(), Math.floor(Date.now() / 300000), pageId(), lc(window.CU && CU.email), [].slice.call(arguments)]); } catch (e) { }
    if (s !== null && s === last) return;
    if (busy() && pageId() === 'attendance') return;           // not while someone is typing on it
    last = s; return orig.apply(this, arguments);
  };
  w.__calm = true; window[name] = w;
}
/* what the attendance screens depend on: the records, plus every filter and tab the person has set */
const controls = () => [].map.call(document.querySelectorAll('#pg-attendance input,#pg-attendance select,#pg-dashboard input,#pg-dashboard select'), e => (e.type === 'checkbox' ? (e.checked ? 1 : 0) : e.value)).join('|') +
  '#' + [].map.call(document.querySelectorAll('#pg-attendance .tab.active'), e => e.textContent).join('|');
const attSig = () => { const a = kvGet('att_records'); const n = a ? a.length : 0, z = n ? a[n - 1] : null; return [n, z && z.clockIn, z && z.clockOut, z && z.punches && z.punches.length, controls()]; };
calm('renderAttendanceDashboard', attSig);
calm('renderAttAnalytics', attSig);
window.addEventListener('load', () => { setTimeout(() => { calm('renderAttendanceDashboard', attSig); calm('renderAttAnalytics', attSig); }, 3000); });
