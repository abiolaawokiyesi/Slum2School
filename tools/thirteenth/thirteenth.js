'use strict';
/* ═══════════════════════════════════════════════════════════════════════════
   v6.15 · 13th month salary, for a chosen member of staff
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

let year = new Date().getFullYear();
const list = () => kv.get(KEY, []);
const save = l => kv.set(KEY, l);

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
  const days = Math.round((to - from) / 864e5) + 1, len = (new Date(Date.UTC(y, 11, 31)) - a) / 864e5 + 1;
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
const BASIS = { full: "One full month's pay", prorata: 'Pro-rata for the months worked', custom: 'Custom amount' };
const DEDL = { paye: 'PAYE only', all: 'Same deductions as monthly salary', none: 'No deductions' };
const staffOn = () => { try { return STAFF.filter(s => isOnPayroll(s) && ((kv.get('salaries', {}) || {})[s.id] || {}).gross); } catch (e) { return []; } };

/* ── the card on the Payroll page ── */
function render() {
  const host = $('s2s-13th-card'); if (!host) return;
  if (!allowed()) { host.style.display = 'none'; return; }
  host.style.display = '';
  const rows = list().filter(r => +r.year === year).sort((a, b) => String(a.name).localeCompare(String(b.name)));
  const yrs = [...new Set(list().map(r => +r.year).concat([year, new Date().getFullYear(), new Date().getFullYear() + 1]))].sort((a, b) => b - a);
  const t = rows.reduce((o, r) => { o.g += +r.gross || 0; o.d += +r.ded || 0; o.n += +r.net || 0; return o; }, { g: 0, d: 0, n: 0 });
  let h = '<div class="ch"><div><div class="ct">13th month salary</div><div class="cs">Pay it to a chosen member of staff. Monthly salaries are not changed.</div></div>' +
    '<div style="display:flex;gap:6px;flex-wrap:wrap"><select class="fsel" id="t13-year" style="height:32px;font-size:11.5px;max-width:92px" onchange="s2s13Year(this.value)">' + yrs.map(y => '<option' + (y === year ? ' selected' : '') + '>' + y + '</option>').join('') + '</select>' +
    '<button class="btn p sm" onclick="s2s13Open()"><i class="ti ti-plus"></i>Add 13th month</button></div></div>';
  if (!rows.length) h += '<div style="padding:14px;color:var(--gr);font-size:12px">No 13th month salary recorded for ' + year + '.</div>';
  else {
    h += '<div style="overflow-x:auto"><table><thead><tr><th>Staff</th><th>Basis</th><th style="text-align:right">Gross</th><th style="text-align:right">Deductions</th><th style="text-align:right">Net</th><th>Paid with</th><th>Status</th><th></th></tr></thead><tbody>' +
      rows.map(r => '<tr><td><strong>' + esc(r.name) + '</strong><div style="font-size:9.5px;color:var(--gr)">' + esc(r.role || '') + '</div></td>' +
        '<td style="font-size:11px">' + esc(BASIS[r.basis] || r.basis) + (r.basis === 'prorata' ? '<div style="font-size:9.5px;color:var(--gr)">' + r.months + ' of 12 months</div>' : '') + '</td>' +
        '<td style="text-align:right">' + f2(r.gross) + '</td><td style="text-align:right">' + f2(r.ded) + '</td><td style="text-align:right;font-weight:600;color:var(--gn)">' + f2(r.net) + '</td>' +
        '<td style="font-size:11px">' + esc(r.period || '') + '</td>' +
        '<td><span class="bdg ' + (r.status === 'Paid' ? 'bg' : 'ba') + '">' + esc(r.status || 'Pending') + '</span></td>' +
        '<td style="white-space:nowrap"><button class="btn sm" title="Payslip" onclick="s2s13Slip(\'' + r.id + '\')"><i class="ti ti-file-text"></i></button> ' +
        '<button class="btn sm" title="Edit" onclick="s2s13Open(\'' + r.id + '\')"><i class="ti ti-edit"></i></button> ' +
        '<button class="btn sm" title="' + (r.status === 'Paid' ? 'Mark as pending' : 'Mark as paid') + '" onclick="s2s13Paid(\'' + r.id + '\')"><i class="ti ti-' + (r.status === 'Paid' ? 'rotate-2' : 'circle-check') + '"></i></button> ' +
        '<button class="btn sm r" title="Remove" onclick="s2s13Del(\'' + r.id + '\')"><i class="ti ti-trash"></i></button></td></tr>').join('') +
      '<tr style="font-weight:700;background:#f1f5f9"><td colspan="2" style="text-align:right">TOTAL (' + rows.length + ')</td><td style="text-align:right">' + f2(t.g) + '</td><td style="text-align:right">' + f2(t.d) + '</td><td style="text-align:right">' + f2(t.n) + '</td><td colspan="3"></td></tr></tbody></table></div>' +
      '<div style="display:flex;gap:6px;margin-top:10px;flex-wrap:wrap"><button class="btn p sm" onclick="s2s13Print()"><i class="ti ti-printer"></i>Print schedule</button><button class="btn sm" onclick="s2s13CSV()"><i class="ti ti-download"></i>Export CSV</button></div>';
  }
  host.innerHTML = h;
}
window.s2s13Year = v => { year = +v || year; render(); };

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
  const sel = (idn, opts, v) => '<select id="' + idn + '">' + opts.map(o => '<option value="' + o[0] + '"' + (o[0] === v ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select>';
  m.innerHTML = '<div class="modal" style="max-width:520px"><div class="modal-hdr"><div class="modal-title">' + (cur ? 'Edit 13th month' : 'Add 13th month') + '</div><button class="modal-x" onclick="document.getElementById(\'s2s-13-modal\').remove()"><i class="ti ti-x"></i></button></div>' +
    '<div class="fl"><label>Staff</label><select id="t13-staff"' + (cur ? ' disabled' : '') + '>' + staff.map(s => '<option value="' + esc(s.id) + '"' + (cur && cur.staffId === s.id ? ' selected' : '') + '>' + esc(s.n) + (s.r ? ' - ' + esc(s.r) : '') + '</option>').join('') + '</select></div>' +
    '<div class="fl-row"><div class="fl"><label>Year</label><input id="t13-y" type="number" value="' + (cur ? cur.year : year) + '"></div>' +
    '<div class="fl"><label>Paid with the payroll of</label>' + sel('t13-per', MON.map((x, i) => [x, x]), cur ? String(cur.period || '').split(' ')[0] : 'December') + '</div></div>' +
    '<div class="fl-row"><div class="fl"><label>Based on</label>' + sel('t13-base', [['gross', 'Gross salary'], ['basic', 'Basic salary']], cur ? (cur.base || 'gross') : 'gross') + '</div>' +
    '<div class="fl"><label>Amount</label>' + sel('t13-basis', Object.keys(BASIS).map(k => [k, BASIS[k]]), cur ? cur.basis : 'full') + '</div></div>' +
    '<div class="fl-row"><div class="fl" id="t13-mw"><label>Months worked in the year</label><input id="t13-mo" type="number" step="0.01" min="0" max="12"></div>' +
    '<div class="fl" id="t13-cw"><label>Custom amount (N)</label><input id="t13-cu" type="number" step="0.01" min="0"></div></div>' +
    '<div class="fl"><label>Deductions</label>' + sel('t13-ded', Object.keys(DEDL).map(k => [k, DEDL[k]]), cur ? cur.ded : 'paye') + '</div>' +
    '<div class="fl"><label>Note (optional)</label><input id="t13-note" value="' + esc(cur ? cur.note : '') + '" placeholder="e.g. Approved by the Executive Director"></div>' +
    '<div id="t13-prev" style="font-size:12px;background:#f8fafc;border:1px solid var(--bd);border-radius:8px;padding:9px 11px;margin:4px 0 10px"></div>' +
    '<div style="display:flex;gap:6px"><button class="btn p" id="t13-save"><i class="ti ti-device-floppy"></i>Save</button><button class="btn" onclick="document.getElementById(\'s2s-13-modal\').remove()">Cancel</button></div></div>';
  document.body.appendChild(m);
  const g = i => $(i), staffRec = () => STAFF.find(s => s.id === g('t13-staff').value) || {};
  if (cur) { g('t13-mo').value = cur.months; g('t13-cu').value = cur.basis === 'custom' ? cur.gross : ''; }
  function read() {
    const s = staffRec(), y = +g('t13-y').value || year, basis = g('t13-basis').value, base = g('t13-base').value;
    const monthly = monthlyBase(s.id, base);
    let months = 12; if (basis === 'prorata') { const mw = g('t13-mo'); if (mw.value === '' || mw.dataset.auto === '1') { mw.value = monthsWorked(s, y); mw.dataset.auto = '1'; } months = Math.min(12, Math.max(0, +mw.value || 0)); }
    let amount = basis === 'custom' ? (+g('t13-cu').value || 0) : (basis === 'prorata' ? monthly * months / 12 : monthly);
    return { s, y, basis, base, monthly, months, amount: r2(amount), ded: g('t13-ded').value, per: g('t13-per').value };
  }
  function preview() {
    g('t13-mw').style.display = g('t13-basis').value === 'prorata' ? '' : 'none';
    g('t13-cw').style.display = g('t13-basis').value === 'custom' ? '' : 'none';
    const p = read(), f = figures(p);
    g('t13-prev').innerHTML = (p.basis !== 'custom' ? 'Monthly ' + (p.base === 'basic' ? 'basic' : 'gross') + ': <strong>' + NGN(p.monthly) + '</strong> · ' : '') + '13th month gross: <strong>' + NGN(f.gross) + '</strong> · deductions <strong>' + NGN(f.ded) + '</strong> · net <strong style="color:var(--gn)">' + NGN(f.net) + '</strong>';
  }
  ['t13-staff', 't13-y', 't13-per', 't13-base', 't13-basis', 't13-mo', 't13-cu', 't13-ded'].forEach(i => { const e = g(i); e.oninput = e.onchange = () => { if (i === 't13-mo') e.dataset.auto = '0'; if (i === 't13-staff' || i === 't13-y') g('t13-mo').dataset.auto = '1'; preview(); }; });
  if (!cur) g('t13-mo').dataset.auto = '1';
  preview();
  g('t13-save').onclick = function () {
    const p = read(); if (!(p.amount > 0)) { say('The amount is zero. Check the salary and the months worked.', 'ti-alert-circle'); return; }
    const f = figures(p), id = cur ? cur.id : 'T13-' + p.y + '-' + p.s.id;
    const dup = list().find(r => r.id === id);
    if (!cur && dup && !confirm(p.s.n + ' already has a 13th month for ' + p.y + '. Replace it?')) return;
    const rec = {
      id, year: p.y, staffId: p.s.id, name: p.s.n, role: p.s.r || '', base: p.base, baseAmount: r2(p.monthly), basis: p.basis, months: p.basis === 'prorata' ? p.months : 12,
      gross: f.gross, ded: f.ded, paye: f.paye, pension: f.pension, nhf: f.nhf, other: f.other, net: f.net, dedMode: p.ded, period: p.per + ' ' + p.y,
      note: g('t13-note').value.trim(), status: (cur || dup || {}).status || 'Pending', paidOn: (cur || dup || {}).paidOn || '',
      by: (cur || dup || {}).by || (CU ? CU.email : ''), at: (cur || dup || {}).at || new Date().toISOString(), upd: new Date().toISOString()
    };
    rec.dedMode = p.ded; rec.ded = f.ded;
    const l = list().filter(r => r.id !== id); l.push(rec); save(l); year = p.y;
    try { audit('13th month salary', p.s.n, null, { year: p.y, gross: f.gross, net: f.net }); } catch (e) { }
    close(); render(); markDirty(id); flush();
    say('13th month saved for ' + p.s.n + ' ✓');
  };
};
window.s2s13Paid = function (id) {
  const l = list(), r = l.find(x => x.id === id); if (!r) return;
  r.status = r.status === 'Paid' ? 'Pending' : 'Paid'; r.paidOn = r.status === 'Paid' ? new Date().toISOString().slice(0, 10) : ''; r.upd = new Date().toISOString();
  save(l); render(); markDirty(id); flush();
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
window.s2s13Print = function () {
  const rows = list().filter(r => +r.year === year).sort((a, b) => String(a.name).localeCompare(String(b.name)));
  if (!rows.length) { say('Nothing to print for ' + year, 'ti-alert-circle'); return; }
  const acct = id => { const s = STAFF.find(x => x.id === id) || {}; return [s.acct || '', s.bank || '']; };
  let g = 0, d = 0, n = 0;
  const tr = rows.map((r, i) => { g += +r.gross; d += +r.ded; n += +r.net; const a = acct(r.staffId);
    return '<tr><td class="c">' + (i + 1) + '</td><td>' + esc(r.name) + (r.basis === 'prorata' ? '<div style="font-size:9.5px;color:#475569">' + r.months + ' of 12 months</div>' : '') + '</td><td>' + esc(r.role || '') + '</td><td>' + esc(a[0]) + '</td><td>' + esc(a[1]) + '</td><td class="r">' + f2(r.gross) + '</td><td class="r">' + f2(r.ded) + '</td><td class="r">' + f2(r.net) + '</td></tr>'; }).join('');
  const w = (() => { try { return numToWordsNaira(Math.round(n)); } catch (e) { return ''; } })();
  const body = '<div class="s2s-page">' + s2sHead('13th Month Salary Schedule') + '<div style="text-align:center;font-weight:700;font-size:12.5px;margin:-6px 0 10px">FOR ' + year + '</div>' +
    '<table><thead><tr><th style="width:28px">S/N</th><th>Staff Name</th><th>Designation</th><th>Account No.</th><th>Bank</th><th class="r">Gross</th><th class="r">Deductions</th><th class="r">Net</th></tr></thead><tbody>' + tr +
    '<tr><td colspan="5" class="r b">TOTAL</td><td class="r b">' + f2(g) + '</td><td class="r b">' + f2(d) + '</td><td class="r b">' + f2(n) + '</td></tr></tbody></table>' +
    (w ? '<div style="text-align:center;font-weight:700;margin-top:14px;font-size:12.5px">' + esc(w.charAt(0).toUpperCase() + w.slice(1)) + '</div>' : '') + '</div>';
  try { s2sPrintWindow('S2S 13th month salary ' + year, body); } catch (e) { say('Printing is not ready. Reload the page.', 'ti-alert-circle'); }
};
window.s2s13CSV = function () {
  const rows = list().filter(r => +r.year === year); if (!rows.length) { say('Nothing to export for ' + year, 'ti-alert-circle'); return; }
  const q = v => { v = v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
  const head = ['Year', 'Staff ID', 'Staff', 'Designation', 'Account no.', 'Bank', 'Basis', 'Months', 'Gross', 'PAYE', 'Pension', 'NHF', 'Other', 'Net', 'Paid with', 'Status', 'Note'];
  const out = [head].concat(rows.map(r => { const s = STAFF.find(x => x.id === r.staffId) || {}; return [r.year, r.staffId, r.name, r.role, s.acct || '', s.bank || '', BASIS[r.basis] || r.basis, r.months, r.gross, r.paye, r.pension, r.nhf, r.other, r.net, r.period, r.status, r.note]; }));
  const b = new Blob([out.map(r => r.map(q).join(',')).join('\r\n')], { type: 'text/csv' }), a = document.createElement('a');
  a.href = URL.createObjectURL(b); a.download = 'S2S_13th_month_' + year + '.csv'; a.click(); say('13th month file exported ✓', 'ti-download');
};

/* ── cloud: queued, never blocks, never overwrites unsent changes ── */
const rowOf = r => ({ id: r.id, year: r.year, staff_id: r.staffId, staff_name: r.name, role: r.role, base: r.base, base_amount: r.baseAmount, basis: r.basis, months: r.months, gross: r.gross, ded_mode: r.dedMode, paye: r.paye, pension: r.pension, nhf: r.nhf, other: r.other, net: r.net, pay_period: r.period, note: r.note || null, status: r.status || 'Pending', paid_on: r.paidOn || null, created_by: r.by || null, created_at: r.at || null, updated_at: r.upd || new Date().toISOString() });
const recOf = x => ({ id: x.id, year: +x.year, staffId: x.staff_id, name: x.staff_name, role: x.role || '', base: x.base || 'gross', baseAmount: +x.base_amount || 0, basis: x.basis || 'full', months: +x.months || 12, gross: +x.gross || 0, dedMode: x.ded_mode || 'paye', paye: +x.paye || 0, pension: +x.pension || 0, nhf: +x.nhf || 0, other: +x.other || 0, ded: r2((+x.paye || 0) + (+x.pension || 0) + (+x.nhf || 0) + (+x.other || 0)), net: +x.net || 0, period: x.pay_period || '', note: x.note || '', status: x.status || 'Pending', paidOn: x.paid_on || '', by: x.created_by || '', at: x.created_at || '', upd: x.updated_at || '' });
function markDirty(id) { const d = kv.get(KEY_DIRTY, {}); d[id] = Date.now(); kv.set(KEY_DIRTY, d); }
let flushing = false;
async function flush() {
  if (flushing || !cloudOn() || !allowed()) return; flushing = true;
  try {
    const dirty = kv.get(KEY_DIRTY, {}), l = list();
    for (const id of Object.keys(dirty)) {
      const r = l.find(x => x.id === id); if (!r) { delete dirty[id]; continue; }
      const res = await SB.from('thirteenth_month').upsert(rowOf(r)); if (res && res.error) { if (/relation|does not exist|schema cache|column/i.test(res.error.message || '')) break; continue; }
      delete dirty[id];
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
    res.data.forEach(x => { if (del.indexOf(x.id) >= 0 || dirty[x.id]) return; by[x.id] = recOf(x); });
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
