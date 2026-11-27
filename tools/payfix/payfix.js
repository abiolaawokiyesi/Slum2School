/* ═══════════════════════════════════════════════════════════════════════════
   Payroll fixes (v6.14.1)
   1. The register and payroll tables no longer jump: fixed columns, fixed staff order,
      and a background cloud refresh redraws only when something really changed.
   2. A cloud refresh never wipes what was typed here (account number, bank, salary...).
      Unsent changes are kept and uploaded again.
   3. The printed payroll always shows the current account details, and asks before
      printing a saved run that no longer matches the register.
   ═══════════════════════════════════════════════════════════════════════════ */
const has = v => v !== undefined && v !== null && v !== '' && v !== '—';
const val = id => { const e = document.getElementById(id); return e ? String(e.value || '').trim() : ''; };
const say = (m, i) => { try { toast(m, i || 'ti-check'); } catch (e) { } };
const salaries = () => DB.kv.get('salaries') || {};
const payUser = () => !!(typeof CU !== 'undefined' && CU && canViewPayroll(CU));
/* the record open in the staff form ('' when adding) */
const editId = () => (window.__s2s610 && window.__s2s610.stTarget) || '';

/* ── fixed order: staff ID order, the same on screen and on paper ── */
const idNum = id => { const m = /(\d+)/.exec(String(id || '')); return m ? +m[1] : 0; };
function sortStaff() { STAFF.sort((a, b) => idNum(a.id) - idNum(b.id) || String(a.n).localeCompare(String(b.n))); }

/* ── changes not yet confirmed by the cloud ── */
const KEY = 's2s_paydirty';
const dirty = () => Object.assign({ staff: {}, sal: {}, del: {} }, DB.kv.get(KEY) || {});
const keepDirty = d => DB.kv.set(KEY, d);
function mark(kind, id) { if (!id) return; const d = dirty(); d[kind][id] = Date.now(); keepDirty(d); }

const CATS = ['Full-Time', 'Contract', 'Auxiliary', 'School'];
let pushing = null, pushError = '';
async function pushNow() {
  pushError = '';
  if (!(typeof SB_READY !== 'undefined' && SB_READY && SB) || navigator.onLine === false || !payUser()) return false;
  const s = await SB.auth.getSession(); if (!(s && s.data && s.data.session)) return false;
  const d = dirty(), sals = salaries();
  const done = (kind, id, stamp) => { const now = dirty(); if (now[kind][id] === stamp) { delete now[kind][id]; keepDirty(now); } };
  for (const id of Object.keys(d.del)) {
    await SB.from('salaries').delete().eq('staff_id', id);
    const r = await SB.from('staff').delete().eq('staff_id', id);
    if (r && r.error) pushError = r.error.message; else done('del', id, d.del[id]);
  }
  for (const id of Object.keys(d.staff)) {
    const x = STAFF.find(q => q.id === id); if (!x) { done('staff', id, d.staff[id]); continue; }
    const row = { staff_id: id, full_name: x.n, role: x.r || null, department: x.d || null, category: CATS.indexOf(x.cat) >= 0 ? x.cat : null, status: x.s || 'Active', start_date: has(x.start) ? x.start : null, account_no: x.acct || null, bank_name: x.bank || null, email: x.email || null };
    let r = await SB.from('staff').upsert(Object.assign({ end_date: has(x.end) ? x.end : null }, row), { onConflict: 'staff_id' });
    if (r && r.error && /end_date/i.test(r.error.message || '')) r = await SB.from('staff').upsert(row, { onConflict: 'staff_id' });
    if (r && r.error) pushError = r.error.message; else done('staff', id, d.staff[id]);
  }
  for (const id of Object.keys(d.sal)) {
    const v = sals[id];
    const r = v && v.gross ? await SB.from('salaries').upsert({ staff_id: id, gross: +v.gross, other_fixed: +(v.other || 0) }) : await SB.from('salaries').delete().eq('staff_id', id);
    if (r && r.error) pushError = r.error.message; else done('sal', id, d.sal[id]);
  }
  return !pushError;
}
function pushDirty() { if (!pushing) pushing = pushNow().catch(e => { pushError = String((e && e.message) || e); return false; }).finally(() => { pushing = null; }); return pushing; }
window.addEventListener('online', () => setTimeout(pushDirty, 2000));

/* ── background refresh: merge, never wipe, redraw only on a real change ── */
const FIELDS = ['id', 'n', 'r', 'd', 'cat', 's', 'start', 'email', 'acct', 'bank', 'end', 'dob', 'd2', 'emp', 'vendor', 'insNsitf', 'insGli'];
const signature = () => JSON.stringify([STAFF.map(s => FIELDS.map(f => s[f] == null ? '' : s[f])), Object.keys(salaries()).sort().map(k => [k, +salaries()[k].gross || 0, +salaries()[k].other || 0])]);
/* SEEN remembers what the cloud has held, so a value removed on another device is not brought back */
const SEEN = 's2s_cloudseen';
function merge(before, salBefore) {
  const d = dirty(), byId = new Map(STAFF.map(s => [s.id, s])), seen = DB.kv.get(SEEN) || {};
  const restore = !(typeof CU !== 'undefined' && CU) || payUser();   // CU is not set yet during sign-in
  const raw = salaries();
  STAFF.forEach(s => ['acct', 'bank', 'email', 'end'].forEach(f => { if (has(s[f])) seen[s.id + '.' + f] = 1; }));
  Object.keys(raw).forEach(id => { seen['sal.' + id] = 1; });
  DB.kv.set(SEEN, seen);
  before.forEach(old => {
    if (d.del[old.id]) return;
    const cur = byId.get(old.id);
    if (!cur) { if (d.staff[old.id]) STAFF.push(old); return; }        // added here, not uploaded yet
    if (d.staff[old.id]) { Object.assign(cur, old); return; }          // edited here, not uploaded yet
    ['acct', 'bank', 'email', 'start', 'end', 'r', 'd', 'cat', 's', 'dob', 'd2', 'emp', 'vendor'].forEach(f => {
      if (has(cur[f]) || !has(old[f]) || seen[old.id + '.' + f]) return;
      cur[f] = old[f]; if (restore && (f === 'acct' || f === 'bank' || f === 'email')) d.staff[old.id] = Date.now();
    });
    ['insNsitf', 'insGli'].forEach(f => { if (cur[f] === undefined && old[f] !== undefined) cur[f] = old[f]; });
  });
  for (let i = STAFF.length - 1; i >= 0; i--) if (d.del[STAFF[i].id]) STAFF.splice(i, 1);
  const sals = salaries();
  Object.keys(salBefore).forEach(id => { if (d.sal[id]) sals[id] = salBefore[id]; else if (restore && !sals[id] && !seen['sal.' + id] && STAFF.some(s => s.id === id)) { sals[id] = salBefore[id]; d.sal[id] = Date.now(); } });
  Object.keys(d.sal).forEach(id => { if (!salBefore[id]) delete sals[id]; });
  DB.kv.set('salaries', sals); keepDirty(d);
}
let hold = 0;
const _rp = window.renderPayroll;
window.renderPayroll = renderPayroll = function () { if (hold) return; return _rp.apply(this, arguments); };
const _rsr = window.renderStaffRegister;
window.renderStaffRegister = renderStaffRegister = function () { if (hold) return; return _rsr.apply(this, arguments); };
function redraw() {
  const page = document.getElementById('pg-payroll'); if (!page || !page.classList.contains('active')) return;
  const box = document.querySelector('.content'), y = box ? box.scrollTop : 0;
  try { refreshPayrollViews(); } catch (e) { }
  if (box) box.scrollTop = y;
}
const _hydrate = window.sbHydrate;
window.sbHydrate = sbHydrate = async function () {
  try { await pushDirty(); } catch (e) { }
  const before = STAFF.map(s => Object.assign({}, s)), salBefore = JSON.parse(JSON.stringify(salaries())), sig = signature();
  const first = STAFF[0];
  hold++;
  try { await _hydrate.apply(this, arguments); }
  finally {
    hold--;
    if (STAFF[0] !== first) merge(before, salBefore);          // only when the roster really came from the cloud
    sortStaff(); saveStaff();
    if (!hold) { try { _augment(); } catch (e) { } }
    if (signature() !== sig) redraw();
    pushDirty();
  }
};
/* the June salary-report fill-in waits until the merge, so it never replaces what was typed here */
const _augment = window.s2sAugmentAccts;
window.s2sAugmentAccts = function () { if (hold) return; return _augment.apply(this, arguments); };
let liveTimer = null;
window.sbLiveRefresh = sbLiveRefresh = function () {
  clearTimeout(liveTimer);
  liveTimer = setTimeout(async () => {
    try { await sbHydrate(); } catch (e) { }
    [() => renderAttendanceDashboard(), () => renderRequisition(), () => renderAnnouncements(), () => renderAnnounceBanner(), () => updateDashAttStatus()].forEach(f => { try { f(); } catch (e) { } });
  }, 1500);
};

/* ── saving and removing staff ── */
const modalOpen = () => { const m = document.getElementById('st-modal'); return !!m && !m.classList.contains('dn'); };
const _save = window.saveStaffEdit;
window.saveStaffEdit = saveStaffEdit = function () {
  const ids = new Set(STAFF.map(s => s.id)), target = editId();
  const acct = val('st-acct').replace(/\s+/g, ''), field = document.getElementById('st-acct');
  if (field) field.value = acct;
  const r = _save.apply(this, arguments);
  if (modalOpen()) return r;                                        // validation stopped the save
  const added = STAFF.find(s => !ids.has(s.id)), id = target || (added && added.id);
  if (!id) return r;
  mark('staff', id); mark('sal', id); sortStaff(); saveStaff(); redraw();
  pushDirty().then(() => { if (pushError) say('Saved on this device. Cloud not updated: ' + pushError, 'ti-cloud-off'); });
  return r;
};
const _del = window.deleteStaffRec;
window.deleteStaffRec = deleteStaffRec = function () {
  const id = editId();
  const r = _del.apply(this, arguments);
  if (id && !STAFF.some(s => s.id === id)) { mark('del', id); pushDirty(); }
  return r;
};

/* ── printing ── */
function sinceRun(run) {
  const sals = salaries(), now = STAFF.filter(s => isOnPayroll(s) && sals[s.id] && sals[s.id].gross);
  const inRun = new Map(run.rows.map(r => [r.id, r]));
  const added = now.filter(s => !inRun.has(s.id)).length, removed = run.rows.filter(r => !now.some(s => s.id === r.id)).length;
  const pay = now.filter(s => { const r = inRun.get(s.id); return r && r.full != null && Math.round(+r.full) !== Math.round(+sals[s.id].gross); }).length;
  return [added ? added + ' added' : '', removed ? removed + ' removed' : '', pay ? pay + ' salary change' + (pay === 1 ? '' : 's') : ''].filter(Boolean).join(', ');
}
/* account number, bank, name and title always come from the register; the amounts of a run stay as run */
function refreshRunDetails(period) {
  const runs = DB.kv.get('payroll_runs') || {}, run = runs[period]; if (!run) return null;
  run.rows.forEach(r => { const s = STAFF.find(x => x.id === r.id); if (!s) return; if (has(s.acct)) r.acct = s.acct; if (has(s.bank)) r.bank = s.bank; if (has(s.n)) r.n = s.n; if (has(s.r)) r.r = s.r; });
  DB.kv.set('payroll_runs', runs); return run;
}
function withRunChoice(print) {
  if (!canViewPayroll(CU)) return print();
  const period = payPeriod(), run = refreshRunDetails(period);
  if (!run) return print();
  const changed = sinceRun(run);
  if (!changed || !confirm('Changed since payroll was run: ' + changed + '.\n\nOK = print the current register.\nCancel = print the saved run.')) return print();
  const runs = DB.kv.get('payroll_runs') || {}; delete runs[period]; DB.kv.set('payroll_runs', runs);
  try { return print(); }
  finally { const again = DB.kv.get('payroll_runs') || {}; again[period] = run; DB.kv.set('payroll_runs', again); }
}
const _print = window.printPayrollDoc;
window.printPayrollDoc = printPayrollDoc = function () { const a = arguments; return withRunChoice(() => _print.apply(this, a)); };

/* "By department" now prints in the same company design */
const money = t => { const n = parseFloat(String(t).replace(/[^\d.]/g, '')); return isFinite(n) ? n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : String(t); };
function parseDept(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html'), page = doc.querySelector('.s2s-page') || doc.body;
  const m = { period: '', sections: [], cats: [], grand: '', words: '', catTitle: 'DEPARTMENTS', catHead: 'DEPARTMENT' };
  let label = '';
  [].slice.call(page.children).forEach(el => {
    const text = (el.textContent || '').trim();
    if (el.tagName === 'DIV') {
      if (/^FOR\s/.test(text)) m.period = text.replace(/^FOR\s+/, '') + ' BY DEPARTMENT';
      else if (/naira/i.test(text) && /center/.test(el.style.textAlign || '')) m.words = text;
      else if (text && text === text.toUpperCase()) label = text;
      return;
    }
    if (el.tagName !== 'TABLE') return;
    const heads = el.querySelectorAll('thead th').length, rows = [].slice.call(el.querySelectorAll('tbody tr')), last = rows.pop();
    const total = last ? money(last.lastElementChild.textContent) : '';
    if (heads >= 7) {
      m.sections.push({ label: label, total: total, rows: rows.map(tr => { const c = tr.children, note = c[1].querySelector('div'); const extra = note ? note.textContent.trim() : ''; if (note) note.remove(); const out = /outsourced.*$/i.exec(c[3].textContent); return { n: c[1].textContent.trim(), note: [extra, out ? out[0].replace(/\)$/, '') : ''].filter(Boolean).join(', '), d: c[2].textContent.trim(), a: c[4].textContent.trim(), b: c[5].textContent.trim(), m: money(c[6].textContent) }; }) });
    } else { m.cats = rows.map(tr => [tr.children[1].textContent.trim(), money(tr.lastElementChild.textContent)]); m.grand = total; }
  });
  return m;
}
const _dept = window.s2sPrintByDept;
if (typeof _dept === 'function') {
  window.s2sPrintByDept = function () {
    const self = this, args = arguments;
    return withRunChoice(function () {
      const keep = window.s2sPrintWindow; let html = null;
      window.s2sPrintWindow = function (t, h) { html = h; };
      try { _dept.apply(self, args); } finally { window.s2sPrintWindow = keep; }
      if (!html) return;
      let m = null; try { m = parseDept(html); } catch (e) { }
      if (!m || !m.sections.length || !window.s2sPayrollDoc || !window.S2S_CF) return keep.call(window, 'S2S Payroll by department', html);
      window.S2S_CF.printFrame(window.s2sPayrollDoc(m));
    });
  };
}

/* ── columns that do not move while data loads, filters or refreshes ── */
(function () {
  const widths = (id, w) => w.map((x, i) => `#${id} th:nth-child(${i + 1}){width:${x}}`).join('');
  const st = document.createElement('style');
  st.textContent = '#staff-reg-table{table-layout:fixed;width:100%;min-width:1060px!important}#pay-reg-table{table-layout:fixed;width:100%;min-width:900px}' +
    '#staff-reg-table td,#pay-reg-table td{overflow-wrap:anywhere;vertical-align:middle}#staff-reg-table tr:hover td,#pay-reg-table tr:hover td{transform:none}' +
    widths('staff-reg-table', ['17%', '16%', '13%', '10%', '9%', '12%', '9%', '7%', '7%']) +
    widths('pay-reg-table', ['18%', '18%', '11%', '9%', '9%', '8%', '8%', '12%', '7%']);
  document.head.appendChild(st);
})();

sortStaff();
