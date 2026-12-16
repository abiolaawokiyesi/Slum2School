'use strict';
/* ═══════════════════════════════════════════════════════════════════════════
   v6.15 · 13th month salary: one person, a department, or all staff
   Reads salaries and staff, never changes them. Records are kept under their
   own key (s2s_13th) and their own cloud table (thirteenth_month).
   ═══════════════════════════════════════════════════════════════════════════ */
if (window.__s2s13) return; window.__s2s13 = true;

const KEY = 's2s_13th', KEY_DIRTY = 's2s_13th_dirty', KEY_DEL = 's2s_13th_del';
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const lc = s => String(s == null ? '' : s).trim().toLowerCase();
const r2 = n => Math.round((+n || 0) * 100) / 100;
const f2 = n => (+n || 0).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const kv = {
  get: (k, d) => { try { const v = DB.kv.get(k); return v == null ? d : v; } catch (e) { return d; } },
  set: (k, v) => { try { DB.kv.set(k, v); } catch (e) { } }
};
const allowed = () => { try { return !!CU && canViewPayroll(CU); } catch (e) { return false; } };
const cloudOn = () => { try { return !!(navigator.onLine !== false && typeof SB_READY !== 'undefined' && SB_READY && SB); } catch (e) { return false; } };
const say = (m, i) => { try { toast(m, i || 'ti-check'); } catch (e) { } };

let year = new Date().getFullYear(), fDept = '';
const list = () => kv.get(KEY, []);
const save = l => kv.set(KEY, l);

/* ── departments (the list HR keeps under Staff register > Departments) ── */
const DEPT_DEFAULT = ['External Relations and Partnerships', 'Finance', 'Admin, Procurement and Logistics', 'Program Management', 'Media and Communication', 'Human Resource', 'Growth and Sustainability', 'Education and Innovation Management', 'Executive Office'];
const deptList = () => { const l = kv.get('s2s_depts', null); return Array.isArray(l) && l.length ? l : DEPT_DEFAULT; };
const deptOfStaff = s => { const l = deptList(); return s && l.indexOf(s.d) >= 0 ? s.d : 'Unassigned'; };
const deptsAll = s => { const l = deptList(), a = []; if (s && l.indexOf(s.d) >= 0) a.push(s.d); String((s && s.d2) || '').split(/;\s*/).forEach(x => { x = x.trim(); if (l.indexOf(x) >= 0 && a.indexOf(x) < 0) a.push(x); }); return a; };

/* ── dates ── */
function parseDay(v) {
  v = String(v == null ? '' : v).trim(); if (!v || v === '—' || v === '-') return null;
  let m = v.match(/^(\d{4})-(\d{2})-(\d{2})/); if (m) return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  m = v.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/); if (m) return new Date(Date.UTC(+m[3], +m[2] - 1, +m[1]));
  m = v.match(/^([A-Za-z]{3,9})\s+(\d{4})$/);
  if (m) { const i = MON.findIndex(x => x.toLowerCase().slice(0, 3) === m[1].toLowerCase().slice(0, 3)); if (i >= 0) return new Date(Date.UTC(+m[2], i, 1)); }
  return null;
}
function monthsWorked(s, y) {
  const a = new Date(Date.UTC(y, 0, 1)), b = new Date(Date.UTC(y, 11, 31));
  const st = parseDay(s && s.start), en = parseDay(s && s.end);
  const from = st && st > a ? st : a, to = en && en < b ? en : b;
  if (to < from) return 0;
  const days = Math.round((to - from) / 864e5) + 1, len = (b - a) / 864e5 + 1;
  return r2(days / len * 12);
}

/* ── the figures ── */
function monthlyBase(id, kind) {
  const sal = (kv.get('salaries', {}) || {})[id] || {}, gross = +sal.gross || 0;
  if (kind !== 'basic') return gross;
  const m = (kv.get('s2s_salcomp', {}) || {})[id];
  const tot = m ? (+m.basic || 0) + (+m.housing || 0) + (+m.transport || 0) + (+m.allow || 0) + (+m.benefit || 0) : 0;
  if (m && tot > 0) return r2(gross * (+m.basic || 0) / tot);
  const c = kv.get('s2s_cfg', {}) || {}, sb = (c.sb === undefined || c.sb === '' || isNaN(+c.sb)) ? 50 : +c.sb;
  return r2(gross * sb / 100);
}
function figures(p) {
  const rates = (() => { try { return getRates(); } catch (e) { return {}; } })();
  const gross = r2(p.amount);
  let paye = 0, pension = 0, nhf = 0, other = 0;
  if (p.ded === 'paye') { paye = gross * (+rates.paye || 0) / 100; }
  else if (p.ded === 'all') { try { const c = calcNet(gross, 0); paye = c.paye; pension = c.pension; nhf = c.nhf; other = c.other; } catch (e) { paye = gross * (+rates.paye || 0) / 100; } }
  paye = r2(paye); pension = r2(pension); nhf = r2(nhf); other = r2(other);
  const ded = r2(paye + pension + nhf + other);
  return { gross, paye, pension, nhf, other, ded, net: r2(gross - ded) };
}
/* one person: months, amount and deductions for the chosen terms */
function work(s, p) {
  const monthly = monthlyBase(s.id, p.base);
  const months = p.basis === 'prorata' ? Math.min(12, Math.max(0, p.months != null ? +p.months : monthsWorked(s, p.y))) : 12;
  const amount = r2(p.basis === 'custom' ? (+p.custom || 0) : (p.basis === 'prorata' ? monthly * months / 12 : monthly));
  return { monthly, months, amount, f: figures({ amount, ded: p.ded }) };
}
const BASIS = { full: "One full month's pay", prorata: 'Pro-rata for the months worked', custom: 'Custom amount' };
const DEDL = { paye: 'PAYE only', all: 'Same deductions as monthly salary', none: 'No deductions' };
const staffOn = () => { try { return STAFF.filter(s => isOnPayroll(s) && ((kv.get('salaries', {}) || {})[s.id] || {}).gross); } catch (e) { return []; } };
const recId = (y, id) => 'T13-' + y + '-' + id;

/* ── the card on the Payroll page ── */
function render() {
  const host = $('s2s-13th-card'); if (!host) return;
  if (!allowed()) { host.style.display = 'none'; return; }
  host.style.display = '';
  const all = list().filter(r => +r.year === year);
  const depts = [...new Set(all.map(r => r.dept || 'Unassigned'))].sort();
  if (fDept && depts.indexOf(fDept) < 0) fDept = '';
  const rows = all.filter(r => !fDept || (r.dept || 'Unassigned') === fDept).sort((a, b) => (a.dept || '').localeCompare(b.dept || '') || String(a.name).localeCompare(String(b.name)));
  const yrs = [...new Set(list().map(r => +r.year).concat([year, new Date().getFullYear(), new Date().getFullYear() + 1]))].sort((a, b) => b - a);
  const t = rows.reduce((o, r) => { o.g += +r.gross || 0; o.d += +r.ded || 0; o.n += +r.net || 0; return o; }, { g: 0, d: 0, n: 0 });
  let h = '<div class="ch"><div><div class="ct">13th month salary</div><div class="cs">For one person, a department or all staff. Monthly salaries are not changed.</div></div>' +
    '<div style="display:flex;gap:6px;flex-wrap:wrap"><select class="fsel" onchange="s2s13Year(this.value)" style="height:32px;font-size:11.5px;max-width:92px">' + yrs.map(y => '<option' + (y === year ? ' selected' : '') + '>' + y + '</option>').join('') + '</select>' +
    (depts.length > 1 ? '<select class="fsel" onchange="s2s13Dept(this.value)" style="height:32px;font-size:11.5px;max-width:190px"><option value="">All departments</option>' + depts.map(d => '<option' + (d === fDept ? ' selected' : '') + '>' + esc(d) + '</option>').join('') + '</select>' : '') +
    '<button class="btn p sm" onclick="s2s13Open()"><i class="ti ti-plus"></i>Add 13th month</button></div></div>';
  if (!rows.length) h += '<div style="padding:14px;color:var(--gr);font-size:12px">No 13th month salary recorded for ' + year + '.</div>';
  else {
    h += '<div style="overflow-x:auto"><table><thead><tr><th>Staff</th><th>Department</th><th>Basis</th><th style="text-align:right">Gross</th><th style="text-align:right">Deductions</th><th style="text-align:right">Net</th><th>Paid with</th><th>Status</th><th></th></tr></thead><tbody>' +
      rows.map(r => '<tr><td><strong>' + esc(r.name) + '</strong><div style="font-size:9.5px;color:var(--gr)">' + esc(r.role || '') + '</div></td>' +
        '<td style="font-size:11px">' + esc(r.dept || 'Unassigned') + '</td>' +
        '<td style="font-size:11px">' + esc(BASIS[r.basis] || r.basis) + (r.basis === 'prorata' ? '<div style="font-size:9.5px;color:var(--gr)">' + r.months + ' of 12 months</div>' : '') + '</td>' +
        '<td style="text-align:right">' + f2(r.gross) + '</td><td style="text-align:right">' + f2(r.ded) + '</td><td style="text-align:right;font-weight:600;color:var(--gn)">' + f2(r.net) + '</td>' +
        '<td style="font-size:11px">' + esc(r.period || '') + '</td>' +
        '<td><span class="bdg ' + (r.status === 'Paid' ? 'bg' : 'ba') + '">' + esc(r.status || 'Pending') + '</span></td>' +
        '<td style="white-space:nowrap"><button class="btn sm" title="Payslip" onclick="s2s13Slip(\'' + r.id + '\')"><i class="ti ti-file-text"></i></button> ' +
        '<button class="btn sm" title="Edit" onclick="s2s13Open(\'' + r.id + '\')"><i class="ti ti-edit"></i></button> ' +
        '<button class="btn sm" title="' + (r.status === 'Paid' ? 'Mark as pending' : 'Mark as paid') + '" onclick="s2s13Paid(\'' + r.id + '\')"><i class="ti ti-' + (r.status === 'Paid' ? 'rotate-2' : 'circle-check') + '"></i></button> ' +
        '<button class="btn sm r" title="Remove" onclick="s2s13Del(\'' + r.id + '\')"><i class="ti ti-trash"></i></button></td></tr>').join('') +
      '<tr style="font-weight:700;background:#f1f5f9"><td colspan="3" style="text-align:right">TOTAL (' + rows.length + ')</td><td style="text-align:right">' + f2(t.g) + '</td><td style="text-align:right">' + f2(t.d) + '</td><td style="text-align:right">' + f2(t.n) + '</td><td colspan="3"></td></tr></tbody></table></div>' +
      '<div style="display:flex;gap:6px;margin-top:10px;flex-wrap:wrap"><button class="btn p sm" onclick="s2s13Print()"><i class="ti ti-printer"></i>Print schedule</button><button class="btn sm" onclick="s2s13CSV()"><i class="ti ti-download"></i>Export CSV</button>' +
      (rows.some(r => r.status !== 'Paid') ? '<button class="btn sm" onclick="s2s13PaidAll()"><i class="ti ti-checks"></i>Mark these as paid</button>' : '') + '</div>';
  }
  host.innerHTML = h;
}
window.s2s13Year = v => { year = +v || year; render(); };
window.s2s13Dept = v => { fDept = v || ''; render(); };

/* ── add or edit ── */
function close() { const m = $('s2s-13-modal'); if (m) m.remove(); }
window.s2s13Open = function (id) {
  if (!allowed()) { say('Payroll is restricted', 'ti-lock'); return; }
  const cur = id ? list().find(r => r.id === id) : null;
  const staff = staffOn(); if (cur && !staff.some(s => s.id === cur.staffId)) { const s0 = STAFF.find(s => s.id === cur.staffId); if (s0) staff.push(s0); }
  if (!staff.length) { say('Set at least one salary first', 'ti-alert-circle'); return; }
  close();
  const m = document.createElement('div'); m.id = 's2s-13-modal'; m.className = 'modal-overlay'; m.style.zIndex = 1500;
  m.onclick = e => { if (e.target === m) close(); };
  const sel = (idn, opts, v) => '<select id="' + idn + '">' + opts.map(o => '<option value="' + esc(o[0]) + '"' + (o[0] === v ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select>';
  const dl = deptList().concat(staff.some(s => deptOfStaff(s) === 'Unassigned') ? ['Unassigned'] : []);
  m.innerHTML = '<div class="modal" style="max-width:600px"><div class="modal-hdr"><div class="modal-title">' + (cur ? 'Edit 13th month' : 'Add 13th month') + '</div><button class="modal-x" onclick="document.getElementById(\'s2s-13-modal\').remove()"><i class="ti ti-x"></i></button></div>' +
    (cur ? '' : '<div class="fl"><label>Who is it for?</label>' + sel('t13-scope', [['one', 'One member of staff'], ['dept', 'A department'], ['all', 'All staff']], 'one') + '</div>') +
    '<div class="fl" id="t13-onew"><label>Staff</label><select id="t13-staff"' + (cur ? ' disabled' : '') + '>' + staff.map(s => '<option value="' + esc(s.id) + '"' + (cur && cur.staffId === s.id ? ' selected' : '') + '>' + esc(s.n) + (s.r ? ' - ' + esc(s.r) : '') + '</option>').join('') + '</select></div>' +
    '<div class="fl" id="t13-deptw" style="display:none"><label>Department</label>' + sel('t13-dept', dl.map(d => [d, d]), dl[0]) + '</div>' +
    '<div class="fl-row"><div class="fl"><label>Year</label><input id="t13-y" type="number" value="' + (cur ? cur.year : year) + '"></div>' +
    '<div class="fl"><label>Paid with the payroll of</label>' + sel('t13-per', MON.map(x => [x, x]), cur ? String(cur.period || '').split(' ')[0] : 'December') + '</div></div>' +
    '<div class="fl-row"><div class="fl"><label>Based on</label>' + sel('t13-base', [['gross', 'Gross salary'], ['basic', 'Basic salary']], cur ? (cur.base || 'gross') : 'gross') + '</div>' +
    '<div class="fl"><label>Amount</label>' + sel('t13-basis', Object.keys(BASIS).map(k => [k, BASIS[k]]), cur ? cur.basis : 'full') + '</div></div>' +
    '<div class="fl-row"><div class="fl" id="t13-mw"><label>Months worked in the year</label><input id="t13-mo" type="number" step="0.01" min="0" max="12"></div>' +
    '<div class="fl" id="t13-cw"><label>Custom amount (N), for each person</label><input id="t13-cu" type="number" step="0.01" min="0"></div></div>' +
    '<div class="fl"><label>Deductions</label>' + sel('t13-ded', Object.keys(DEDL).map(k => [k, DEDL[k]]), cur ? cur.ded : 'paye') + '</div>' +
    '<div class="fl" id="t13-outw" style="display:none"><label style="display:flex;gap:6px;align-items:center;font-weight:500"><input type="checkbox" id="t13-outs"> Include staff employed by another company (outsourced)</label></div>' +
    '<div class="fl"><label>Note (optional)</label><input id="t13-note" value="' + esc(cur ? cur.note : '') + '" placeholder="e.g. Approved by the Executive Director"></div>' +
    '<div id="t13-list" style="display:none;max-height:240px;overflow:auto;border:1px solid var(--bd);border-radius:8px;margin:2px 0 8px"></div>' +
    '<div id="t13-prev" style="font-size:12px;background:#f8fafc;border:1px solid var(--bd);border-radius:8px;padding:9px 11px;margin:4px 0 10px"></div>' +
    '<div style="display:flex;gap:6px"><button class="btn p" id="t13-save"><i class="ti ti-device-floppy"></i>Save</button><button class="btn" onclick="document.getElementById(\'s2s-13-modal\').remove()">Cancel</button></div></div>';
  document.body.appendChild(m);
  const g = i => $(i), scope = () => (g('t13-scope') ? g('t13-scope').value : 'one');
  if (cur) { g('t13-mo').value = cur.months; g('t13-cu').value = cur.basis === 'custom' ? cur.gross : ''; }
  const terms = () => ({ y: +g('t13-y').value || year, basis: g('t13-basis').value, base: g('t13-base').value, ded: g('t13-ded').value, custom: +g('t13-cu').value || 0, per: g('t13-per').value });
  /* who is included for a department or all staff */
  const picked = {};
  function group() {
    const sc = scope(), d = sc === 'dept' ? g('t13-dept').value : null, outs = g('t13-outs').checked;
    return staff.filter(s => (outs || s.emp !== 'outsourced') && (sc === 'all' || (d === 'Unassigned' ? !deptsAll(s).length : deptsAll(s).indexOf(d) >= 0)));
  }
  function preview() {
    const sc = scope(), p = terms();
    g('t13-onew').style.display = sc === 'one' ? '' : 'none'; g('t13-deptw').style.display = sc === 'dept' ? '' : 'none';
    g('t13-outw').style.display = sc === 'one' ? 'none' : ''; g('t13-list').style.display = sc === 'one' ? 'none' : '';
    g('t13-mw').style.display = p.basis === 'prorata' && sc === 'one' ? '' : 'none'; g('t13-cw').style.display = p.basis === 'custom' ? '' : 'none';
    if (sc === 'one') {
      const s = staff.find(x => x.id === g('t13-staff').value) || {}, mo = g('t13-mo');
      if (p.basis === 'prorata' && (mo.value === '' || mo.dataset.auto === '1')) { mo.value = monthsWorked(s, p.y); mo.dataset.auto = '1'; }
      const w = work(s, Object.assign({}, p, { months: p.basis === 'prorata' ? +mo.value || 0 : null }));
      g('t13-prev').innerHTML = (p.basis !== 'custom' ? 'Monthly ' + (p.base === 'basic' ? 'basic' : 'gross') + ': <strong>' + NGN(w.monthly) + '</strong> · ' : '') + '13th month gross: <strong>' + NGN(w.f.gross) + '</strong> · deductions <strong>' + NGN(w.f.ded) + '</strong> · net <strong style="color:var(--gn)">' + NGN(w.f.net) + '</strong>';
      return;
    }
    const gs = group(); gs.forEach(s => { if (picked[s.id] === undefined) picked[s.id] = true; });
    let tg = 0, td = 0, tn = 0, n = 0;
    const rows = gs.map(s => { const w = work(s, p), on = picked[s.id] && w.amount > 0; if (on) { tg += w.f.gross; td += w.f.ded; tn += w.f.net; n++; }
      return '<tr><td><input type="checkbox" data-s="' + esc(s.id) + '"' + (picked[s.id] ? ' checked' : '') + (w.amount > 0 ? '' : ' disabled') + '></td><td>' + esc(s.n) + '<div style="font-size:9.5px;color:var(--gr)">' + esc(deptOfStaff(s)) + (s.emp === 'outsourced' ? ' · outsourced' : '') + '</div></td><td style="text-align:right">' + (p.basis === 'prorata' ? w.months : '') + '</td><td style="text-align:right">' + f2(w.f.gross) + '</td><td style="text-align:right">' + f2(w.f.net) + '</td></tr>'; }).join('');
    g('t13-list').innerHTML = gs.length ? '<table style="font-size:11.5px"><thead><tr><th style="width:26px"></th><th>Staff</th><th style="text-align:right">' + (p.basis === 'prorata' ? 'Months' : '') + '</th><th style="text-align:right">Gross</th><th style="text-align:right">Net</th></tr></thead><tbody>' + rows + '</tbody></table>' : '<div style="padding:12px;color:var(--gr);font-size:12px">Nobody on payroll with a salary matches.</div>';
    [].forEach.call(g('t13-list').querySelectorAll('input[data-s]'), c => { c.onchange = () => { picked[c.dataset.s] = c.checked; preview(); }; });
    g('t13-prev').innerHTML = '<strong>' + n + '</strong> of ' + gs.length + ' staff · gross <strong>' + NGN(tg) + '</strong> · deductions <strong>' + NGN(td) + '</strong> · net <strong style="color:var(--gn)">' + NGN(tn) + '</strong>';
  }
  ['t13-scope', 't13-staff', 't13-dept', 't13-outs', 't13-y', 't13-per', 't13-base', 't13-basis', 't13-mo', 't13-cu', 't13-ded'].forEach(i => { const e = g(i); if (!e) return; e.oninput = e.onchange = () => { if (i === 't13-mo') e.dataset.auto = '0'; if (i === 't13-staff' || i === 't13-y') g('t13-mo').dataset.auto = '1'; if (i === 't13-scope' || i === 't13-dept' || i === 't13-outs') Object.keys(picked).forEach(k => delete picked[k]); preview(); }; });
  if (!cur) g('t13-mo').dataset.auto = '1';
  preview();

  g('t13-save').onclick = function () {
    const sc = scope(), p = terms(), now = new Date().toISOString();
    const make = (s, w, prev) => ({
      id: recId(p.y, s.id), year: p.y, staffId: s.id, name: s.n, role: s.r || '', dept: deptOfStaff(s), base: p.base, baseAmount: r2(w.monthly), basis: p.basis, months: p.basis === 'prorata' ? w.months : 12,
      gross: w.f.gross, ded: w.f.ded, paye: w.f.paye, pension: w.f.pension, nhf: w.f.nhf, other: w.f.other, net: w.f.net, dedMode: p.ded, period: p.per + ' ' + p.y,
      note: g('t13-note').value.trim(), status: (prev || {}).status || 'Pending', paidOn: (prev || {}).paidOn || '', by: (prev || {}).by || (CU ? CU.email : ''), at: (prev || {}).at || now, upd: now
    });
    if (sc === 'one') {
      const s = cur ? (STAFF.find(x => x.id === cur.staffId) || {}) : (staff.find(x => x.id === g('t13-staff').value) || {});
      const w = work(s, Object.assign({}, p, { months: p.basis === 'prorata' ? +g('t13-mo').value || 0 : null }));
      if (!(w.amount > 0)) { say('The amount is zero. Check the salary and the months worked.', 'ti-alert-circle'); return; }
      const id = cur ? cur.id : recId(p.y, s.id), dup = list().find(r => r.id === id);
      if (!cur && dup && !confirm(s.n + ' already has a 13th month for ' + p.y + '. Replace it?')) return;
      const rec = make(s, w, cur || dup); rec.id = id;
      const l = list().filter(r => r.id !== id); l.push(rec); save(l); year = p.y; fDept = '';
      try { audit('13th month salary', s.n, null, { year: p.y, gross: rec.gross, net: rec.net }); } catch (e) { }
      close(); render(); markDirty(id); flush(); say('13th month saved for ' + s.n + ' ✓');
      return;
    }
    const gs = group().filter(s => picked[s.id]).map(s => ({ s, w: work(s, p) })).filter(x => x.w.amount > 0);
    if (!gs.length) { say('Nobody is selected, or the amounts are zero.', 'ti-alert-circle'); return; }
    const have = gs.filter(x => list().some(r => r.id === recId(p.y, x.s.id)));
    if (have.length && !confirm(have.length + ' of these staff already have a 13th month for ' + p.y + '. Replace those and keep the rest?')) return;
    const l = list(), ids = {}; gs.forEach(x => { ids[recId(p.y, x.s.id)] = 1; });
    const keep = l.filter(r => !ids[r.id]), out = keep.slice();
    gs.forEach(x => { const prev = l.find(r => r.id === recId(p.y, x.s.id)); out.push(make(x.s, x.w, prev)); markDirty(recId(p.y, x.s.id)); });
    save(out); year = p.y; fDept = sc === 'dept' ? g('t13-dept').value : '';
    try { audit('13th month salary', sc === 'dept' ? g('t13-dept').value : 'All staff', null, { year: p.y, staff: gs.length, gross: r2(gs.reduce((a, x) => a + x.w.f.gross, 0)) }); } catch (e) { }
    close(); render(); flush(); say('13th month saved for ' + gs.length + ' staff ✓');
  };
};
window.s2s13Paid = function (id) {
  const l = list(), r = l.find(x => x.id === id); if (!r) return;
  r.status = r.status === 'Paid' ? 'Pending' : 'Paid'; r.paidOn = r.status === 'Paid' ? new Date().toISOString().slice(0, 10) : ''; r.upd = new Date().toISOString();
  save(l); render(); markDirty(id); flush();
};
window.s2s13PaidAll = function () {
  const l = list(), today = new Date().toISOString().slice(0, 10); let n = 0;
  l.forEach(r => { if (+r.year === year && (!fDept || (r.dept || 'Unassigned') === fDept) && r.status !== 'Paid') { r.status = 'Paid'; r.paidOn = today; r.upd = new Date().toISOString(); markDirty(r.id); n++; } });
  if (!n) return; if (!confirm('Mark ' + n + ' as paid?')) { return; }
  save(l); render(); flush(); say(n + ' marked as paid ✓');
};
window.s2s13Del = function (id) {
  const r = list().find(x => x.id === id); if (!r) return;
  if (!confirm('Remove the 13th month for ' + r.name + ' (' + r.year + ')?\n\nTheir salary is not affected.')) return;
  save(list().filter(x => x.id !== id));
  const d = kv.get(KEY_DEL, []); if (d.indexOf(id) < 0) d.push(id); kv.set(KEY_DEL, d);
  const dirty = kv.get(KEY_DIRTY, {}); delete dirty[id]; kv.set(KEY_DIRTY, dirty);
  try { audit('Removed 13th month salary', r.name, { year: r.year, gross: r.gross }, null); } catch (e) { }
  render(); flush();
};

/* ── payslip, schedule, file ── */
window.s2s13Slip = function (id) {
  const r = list().find(x => x.id === id); if (!r) return;
  const p = { period: '13th month salary ' + r.year, gross: r.gross, paye: r.paye, pension: r.pension, nhf: r.nhf, other: r.other, totalDed: r.ded, net: r.net };
  try {
    lastSlip = Object.assign({ name: r.name, role: r.role }, p);
    $('slip-body').innerHTML = slipHTML(r.name, r.role, p) + (r.basis === 'prorata' ? '<div style="font-size:10.5px;color:var(--gr);margin-top:6px">' + r.months + ' of 12 months worked in ' + r.year + '</div>' : '') + (r.note ? '<div style="font-size:10.5px;color:var(--gr);margin-top:4px">' + esc(r.note) + '</div>' : '');
    $('slip-modal').classList.remove('dn');
  } catch (e) { say('Could not open the payslip', 'ti-alert-circle'); }
};
const shown = () => list().filter(r => +r.year === year && (!fDept || (r.dept || 'Unassigned') === fDept)).sort((a, b) => (a.dept || '').localeCompare(b.dept || '') || String(a.name).localeCompare(String(b.name)));
window.s2s13Print = function () {
  const rows = shown();
  if (!rows.length) { say('Nothing to print for ' + year, 'ti-alert-circle'); return; }
  const acct = id => { const s = STAFF.find(x => x.id === id) || {}; return [s.acct || '', s.bank || '']; };
  const order = deptList().concat(['Unassigned']), groups = {};
  rows.forEach(r => { (groups[r.dept || 'Unassigned'] = groups[r.dept || 'Unassigned'] || []).push(r); });
  const names = Object.keys(groups).sort((a, b) => (order.indexOf(a) < 0 ? 99 : order.indexOf(a)) - (order.indexOf(b) < 0 ? 99 : order.indexOf(b)));
  let G = 0, D = 0, N = 0, body = '<div class="s2s-page">' + s2sHead('13th Month Salary Schedule') + '<div style="text-align:center;font-weight:700;font-size:12.5px;margin:-6px 0 10px">FOR ' + year + (fDept ? ' - ' + esc(fDept.toUpperCase()) : '') + '</div>';
  names.forEach(dn => {
    let g = 0, d = 0, n = 0;
    const tr = groups[dn].map((r, i) => { g += +r.gross; d += +r.ded; n += +r.net; const a = acct(r.staffId);
      return '<tr><td class="c">' + (i + 1) + '</td><td>' + esc(r.name) + (r.basis === 'prorata' ? '<div style="font-size:9.5px;color:#475569">' + r.months + ' of 12 months</div>' : '') + '</td><td>' + esc(r.role || '') + '</td><td>' + esc(a[0]) + '</td><td>' + esc(a[1]) + '</td><td class="r">' + f2(r.gross) + '</td><td class="r">' + f2(r.ded) + '</td><td class="r">' + f2(r.net) + '</td></tr>'; }).join('');
    G += g; D += d; N += n;
    if (names.length > 1) body += '<div style="font-weight:700;font-size:12px;margin:14px 0 3px;color:#0D1B3E">' + esc(dn.toUpperCase()) + '</div>';
    body += '<table><thead><tr><th style="width:28px">S/N</th><th>Staff Name</th><th>Designation</th><th>Account No.</th><th>Bank</th><th class="r">Gross</th><th class="r">Deductions</th><th class="r">Net</th></tr></thead><tbody>' + tr +
      '<tr><td colspan="5" class="r b">' + (names.length > 1 ? 'SUB-TOTAL' : 'TOTAL') + '</td><td class="r b">' + f2(g) + '</td><td class="r b">' + f2(d) + '</td><td class="r b">' + f2(n) + '</td></tr></tbody></table>';
  });
  if (names.length > 1) body += '<table style="margin-top:12px"><tbody><tr><td class="r b">GRAND TOTAL (' + rows.length + ' staff)</td><td class="r b" style="width:105px">' + f2(G) + '</td><td class="r b" style="width:105px">' + f2(D) + '</td><td class="r b" style="width:105px">' + f2(N) + '</td></tr></tbody></table>';
  const w = (() => { try { return numToWordsNaira(Math.round(N)); } catch (e) { return ''; } })();
  body += (w ? '<div style="text-align:center;font-weight:700;margin-top:14px;font-size:12.5px">' + esc(w.charAt(0).toUpperCase() + w.slice(1)) + '</div>' : '') + '</div>';
  try { s2sPrintWindow('S2S 13th month salary ' + year, body); } catch (e) { say('Printing is not ready. Reload the page.', 'ti-alert-circle'); }
};
window.s2s13CSV = function () {
  const rows = shown(); if (!rows.length) { say('Nothing to export for ' + year, 'ti-alert-circle'); return; }
  const q = v => { v = v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
  const head = ['Year', 'Staff ID', 'Staff', 'Department', 'Designation', 'Account no.', 'Bank', 'Basis', 'Months', 'Gross', 'PAYE', 'Pension', 'NHF', 'Other', 'Net', 'Paid with', 'Status', 'Note'];
  const out = [head].concat(rows.map(r => { const s = STAFF.find(x => x.id === r.staffId) || {}; return [r.year, r.staffId, r.name, r.dept || '', r.role, s.acct || '', s.bank || '', BASIS[r.basis] || r.basis, r.months, r.gross, r.paye, r.pension, r.nhf, r.other, r.net, r.period, r.status, r.note]; }));
  const b = new Blob([out.map(r => r.map(q).join(',')).join('\r\n')], { type: 'text/csv' }), a = document.createElement('a');
  a.href = URL.createObjectURL(b); a.download = 'S2S_13th_month_' + year + (fDept ? '_' + fDept.replace(/[^A-Za-z0-9]+/g, '_') : '') + '.csv'; a.click(); say('13th month file exported ✓', 'ti-download');
};

/* ── cloud: queued, never blocks, never overwrites unsent changes ── */
const rowOf = r => ({ id: r.id, year: r.year, staff_id: r.staffId, staff_name: r.name, role: r.role, dept: r.dept || null, base: r.base, base_amount: r.baseAmount, basis: r.basis, months: r.months, gross: r.gross, ded_mode: r.dedMode, paye: r.paye, pension: r.pension, nhf: r.nhf, other: r.other, net: r.net, pay_period: r.period, note: r.note || null, status: r.status || 'Pending', paid_on: r.paidOn || null, created_by: r.by || null, created_at: r.at || null, updated_at: r.upd || new Date().toISOString() });
const recOf = x => ({ id: x.id, year: +x.year, staffId: x.staff_id, name: x.staff_name, role: x.role || '', dept: x.dept || '', base: x.base || 'gross', baseAmount: +x.base_amount || 0, basis: x.basis || 'full', months: +x.months || 12, gross: +x.gross || 0, dedMode: x.ded_mode || 'paye', paye: +x.paye || 0, pension: +x.pension || 0, nhf: +x.nhf || 0, other: +x.other || 0, ded: r2((+x.paye || 0) + (+x.pension || 0) + (+x.nhf || 0) + (+x.other || 0)), net: +x.net || 0, period: x.pay_period || '', note: x.note || '', status: x.status || 'Pending', paidOn: x.paid_on || '', by: x.created_by || '', at: x.created_at || '', upd: x.updated_at || '' });
function markDirty(id) { const d = kv.get(KEY_DIRTY, {}); d[id] = Date.now(); kv.set(KEY_DIRTY, d); }
let flushing = false;
async function flush() {
  if (flushing || !cloudOn() || !allowed()) return; flushing = true;
  try {
    const dirty = kv.get(KEY_DIRTY, {}), l = list(), ids = Object.keys(dirty);
    for (let i = 0; i < ids.length; i += 100) {
      const part = ids.slice(i, i + 100).map(id => l.find(x => x.id === id)).filter(Boolean);
      ids.slice(i, i + 100).forEach(id => { if (!l.some(x => x.id === id)) delete dirty[id]; });
      if (!part.length) continue;
      let res = await SB.from('thirteenth_month').upsert(part.map(rowOf));
      if (res && res.error && /dept/i.test(res.error.message || '')) res = await SB.from('thirteenth_month').upsert(part.map(r => { const o = rowOf(r); delete o.dept; return o; }));
      if (res && res.error) { if (/relation|does not exist|schema cache|column/i.test(res.error.message || '')) break; continue; }
      part.forEach(r => { delete dirty[r.id]; });
    }
    kv.set(KEY_DIRTY, dirty);
    const del = kv.get(KEY_DEL, []), left = [];
    for (const id of del) { const res = await SB.from('thirteenth_month').delete().eq('id', id); if (res && res.error) left.push(id); }
    kv.set(KEY_DEL, left);
  } catch (e) { } finally { flushing = false; }
}
async function pull() {
  if (!cloudOn() || !allowed()) return;
  try {
    const res = await SB.from('thirteenth_month').select('*'); if (!res || res.error || !res.data) return;
    const dirty = kv.get(KEY_DIRTY, {}), del = kv.get(KEY_DEL, []), l = list(), by = {}; l.forEach(r => { by[r.id] = r; });
    res.data.forEach(x => { if (del.indexOf(x.id) >= 0 || dirty[x.id]) return; const mine = by[x.id]; by[x.id] = recOf(x); if (!by[x.id].dept && mine && mine.dept) by[x.id].dept = mine.dept; });
    save(Object.keys(by).map(k => by[k])); render();
  } catch (e) { }
}

/* ── hooks ── */
const _rp = window.renderPayroll;
window.renderPayroll = renderPayroll = function () { const r = _rp.apply(this, arguments); try { render(); } catch (e) { } return r; };
const _hyd = window.sbHydrate;
window.sbHydrate = sbHydrate = async function () { const r = await _hyd.apply(this, arguments); try { await flush(); await pull(); } catch (e) { } return r; };
window.addEventListener('online', () => { flush(); });
window.s2s13Render = render;
