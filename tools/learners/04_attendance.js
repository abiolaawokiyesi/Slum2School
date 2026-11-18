/* ═══════════════════════════════════════════════════════════════════════════
   Learner Records · print helpers, daily register, weekly returns
   ═══════════════════════════════════════════════════════════════════════════ */

/* ── print on the company letterhead (same logo and footer as the requisition) ── */
const LRP_CSS = `
table.lrp{font-size:7.5pt;line-height:9.4pt}
table.lrp th{font-size:7pt;padding:2.4pt 2pt 0 3pt;line-height:8.6pt}
table.lrp td{padding:2.4pt 2pt 1.4pt 3pt}
table.lrp tr.hd{height:18pt}table.lrp tr.rw{height:15pt}
table.lrp td:last-child,table.lrp th:last-child{padding-left:3pt}
table.lrp td.c,table.lrp th.c{text-align:center;padding-left:1pt}
.lrp-note{margin:8pt 0 0 24.8pt;font:400 7.5pt/9.5pt Arial,Helvetica,sans-serif;color:#333}
.lrp-sig{display:flex;gap:30pt;margin:26pt 0 0 24.8pt;font:400 8pt Arial,Helvetica,sans-serif}.lrp-sig div{border-top:.75pt solid #000;width:150pt;padding-top:3pt}
`;
function ptable(widths, heads, rows, cls) {
  const cg = '<colgroup>' + widths.map(w => `<col style="width:${w}pt">`).join('') + '</colgroup>';
  const hd = '<thead><tr class="hd">' + heads.map(h => `<th${/^~/.test(h) ? ' class="c"' : ''}>${esc(String(h).replace(/^~/, ''))}</th>`).join('') + '</tr></thead>';
  const total = widths.reduce((a, b) => a + b, 0);
  return `<table class="pt lrp ${cls || ''}" style="margin-top:5.2pt;width:${total}pt">${cg}${hd}<tbody>${rows.map(r => '<tr class="rw">' + r.map((c, i) => `<td${/^~/.test(heads[i]) ? ' class="c"' : ''}>${c}</td>`).join('') + '</tr>').join('')}</tbody></table>`;
}
function printPortrait(heading, label, body, note, sig) {
  const CF = window.S2S_CF, PAY = window.S2S_PAY; if (!CF || !PAY) return bad('Printing is not ready yet. Reload the page.');
  audit('Printed', heading, '');
  const h = PAY.head(heading) + (label ? PAY.secLabel(label, true) : '') + body + (note ? `<div class="lrp-note">${esc(note)}</div>` : '') + (sig ? `<div class="lrp-sig">${sig.map(s => `<div>${esc(s)}</div>`).join('')}</div>` : '');
  CF.printFrame('<!DOCTYPE html><html><head><meta charset="utf-8"><title>' + esc('S2S - ' + heading) + '</title><style>' + CF.PRINT_CSS + PAY.css + LRP_CSS + '</style></head><body>' +
    `<div class="cf-sh">${CF.layer({ memo: false, bar: false })}<div class="cf-flow">${h}</div></div><scr` + 'ipt>(' + PAY.paginate.toString() + ')();</scr' + 'ipt></body></html>');
}
function printLandscape(title, sub, body, note, sig) {
  const CF = window.S2S_CF, PAY = window.S2S_PAY; if (!CF || !PAY) return bad('Printing is not ready yet. Reload the page.');
  audit('Printed', title, '');
  const src = [...CF.layer({ memo: false, bar: false }).matchAll(/src="([^"]+)"/g)].map(m => m[1]);
  const css = '@page{size:A4 landscape;margin:0}.cf-sh{width:297mm;height:209.9mm}table.pt{margin-left:24pt}';
  const head = `<div style="margin:16pt 0 0;text-align:center;font:700 15pt/18pt Arial,Helvetica,sans-serif">SLUM2SCHOOL AFRICA</div><div style="text-align:center;font:700 10.5pt/13pt Arial,Helvetica,sans-serif;margin-top:2pt">${esc(title)}</div><div style="text-align:center;font:400 8pt/10pt Arial,Helvetica,sans-serif;margin-top:1pt">${esc(sub || '')}</div>`;
  const paginate = PAY.paginate.toString().replace('776*PT', '545*PT').replace('88*PT', '58*PT');
  CF.printFrame('<!DOCTYPE html><html><head><meta charset="utf-8"><title>' + esc('S2S - ' + title) + '</title><style>' + CF.PRINT_CSS + PAY.css + LRP_CSS + css + '</style></head><body>' +
    `<div class="cf-sh"><img class="cf-ab cf-bg" alt="" src="${src[0]}" style="left:0;top:0;width:100%;height:100%;object-fit:cover"><img class="cf-ab" alt="" src="${src[1]}" style="left:10pt;top:8pt;width:78pt;height:37.4pt"><img class="cf-ab" alt="" src="${src[2]}" style="left:22pt;top:555pt;width:114pt;height:27.4pt"><div class="cf-flow">${head}${body}${note ? `<div class="lrp-note">${esc(note)}</div>` : ''}${sig ? `<div class="lrp-sig">${sig.map(s => `<div>${esc(s)}</div>`).join('')}</div>` : ''}</div></div><scr` + 'ipt>(' + paginate + ')();</scr' + 'ipt></body></html>');
}
LR.printPortrait = printPortrait; LR.printLandscape = printLandscape;

/* ═════════════ daily register ═════════════ */
S.att = null;
function loadAtt() {
  const classId = S.classId, date = S.date, doc = attDoc(classId, date);
  const ids = doc ? doc.r.filter(id => learner(id)) : rosterOf(classId).map(l => l.id);
  if (doc) rosterOf(classId).forEach(l => { if (ids.indexOf(l.id) < 0 && l.enrolDate <= date) ids.push(l.id); });
  S.att = { classId: classId, date: date, ids: ids, marks: {}, notes: {}, existing: !!doc, at: doc && doc.at, by: doc && doc.name, dirty: false };
  ids.forEach(id => { S.att.marks[id] = (doc && doc.x && doc.x[id]) || 'P'; if (doc && doc.n && doc.n[id]) S.att.notes[id] = doc.n[id]; });
}
const attSub = () => S.sub.att || 'daily';
const minDate = () => isAdmin() ? '2020-01-01' : addDays(today(), -14);
function attCounts() {
  const c = { P: 0, L: 0, A: 0, E: 0 }; S.att.ids.forEach(id => { c[S.att.marks[id]]++; });
  return c;
}
function attSummaryHTML() {
  const c = attCounts(), n = S.att.ids.length;
  return `<span class="bdg bg">Present ${c.P}</span> <span class="bdg ba">Late ${c.L}</span> <span class="bdg br">Absent ${c.A}</span> <span class="bdg bv">Excused ${c.E}</span> <span class="lr-note">of ${n} learners · ${pct(c.P + c.L, n) == null ? '-' : pct(c.P + c.L, n) + '% present'}</span>`;
}
function attRow(id) {
  const l = learner(id), m = S.att.marks[id];
  return `<tr data-id="${esc(id)}"><td>${esc(fullName(l))}<div class="lr-note" style="font-family:monospace">${esc(id)}</div></td>
   <td><div class="lr-seg">${['P', 'L', 'A', 'E'].map(c => `<button class="${c}${m === c ? ' on' : ''}" data-a="mark" data-p="${esc(id)}|${c}" title="${ABS_CODES[c]}">${c}</button>`).join('')}</div></td>
   <td><input class="lr-in" data-i="note" data-p="${esc(id)}" value="${esc(S.att.notes[id] || '')}" placeholder="${m === 'A' || m === 'E' ? 'Reason, if known' : ''}" style="width:100%;min-width:130px;${m === 'A' || m === 'E' ? '' : 'visibility:hidden'}"></td></tr>`;
}
function dailyHTML() {
  if (!S.classId) return noClass();
  if (!S.att || S.att.classId !== S.classId || S.att.date !== S.date) loadAtt();
  const a = S.att, sd = isSchoolDay(a.date), c = cls(S.classId);
  return `<div class="card"><div class="ch"><div><div class="ct">Daily register</div><div class="cs">Take the register for every learner in your class, every school day.</div></div></div>
  <div class="lr-bar">${classSelect('', S.classId, 'attClass')}
    <button class="btn sm" data-a="attStep" data-p="-1" title="Previous school day"><i class="ti ti-chevron-left"></i></button>
    <input type="date" class="lr-in" value="${a.date}" min="${minDate()}" max="${today()}" data-c="attDate">
    <button class="btn sm" data-a="attStep" data-p="1" title="Next school day"><i class="ti ti-chevron-right"></i></button>
    <span style="font-size:12px;font-weight:600;color:var(--nv)">${new Date(U(a.date)).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })}</span></div>
  ${!sd ? `<div class="lr-note" style="background:#fffbeb;border:1px solid #fde68a;border-radius:8px;padding:7px 10px;margin-bottom:8px;color:#92400e">${dow(a.date) > 4 ? 'This is a weekend.' : isHoliday(a.date) ? 'This date is marked as a holiday.' : 'This date is outside the term dates set in Setup.'} You can still save a register if school was open.</div>` : ''}
  ${a.existing ? `<div class="lr-note" style="margin-bottom:8px">Register already saved${a.at ? ' at ' + esc(a.at.slice(11, 16)) : ''}${a.by ? ' by ' + esc(a.by) : ''}. You can correct it and save again.</div>` : ''}
  ${!a.ids.length ? empty('No active learners in this class. Enrol learners first.') : `
  <div style="display:flex;gap:7px;flex-wrap:wrap;align-items:center;margin-bottom:8px"><button class="btn sm" data-a="markAll"><i class="ti ti-checks"></i>Everyone present</button><span id="att-sum">${attSummaryHTML()}</span></div>
  <div class="lr-wrap"><table class="lr-tbl"><thead><tr><th>Learner</th><th>P present · L late · A absent · E excused</th><th>Reason</th></tr></thead><tbody>${a.ids.map(attRow).join('')}</tbody></table></div>
  <div style="display:flex;gap:7px;justify-content:flex-end;margin-top:10px;flex-wrap:wrap;align-items:center"><span class="lr-note" id="att-saved"></span><button class="btn p" data-a="attSave"><i class="ti ti-device-floppy"></i>Save register</button></div>`}</div>
  ${recentRegs()}`;
}
function recentRegs() {
  const days = schoolDays(addDays(today(), -21), today()).slice(-10).reverse();
  return `<div class="card"><div class="ch"><div class="ct">Last school days</div><div class="cs">Green means the register was taken. Click a day to open it.</div></div><div style="display:flex;gap:6px;flex-wrap:wrap">${days.map(d => { const x = attDoc(S.classId, d); const st = x ? classAttStats(S.classId, d, d) : null; return `<button class="btn sm" data-a="attDay" data-p="${d}" style="${x ? 'background:#dcfce7;border-color:#86efac' : 'background:#fee2e2;border-color:#fca5a5'}">${shortD(d)}${st && st.pct != null ? ' · ' + st.pct + '%' : ' · none'}</button>`; }).join('') || '<span class="lr-note">No school days yet in the calendar.</span>'}</div></div>`;
}
X.attClass = (p, el) => { S.classId = el.value; S.att = null; render(); };
X.attDate = (p, el) => { if (!el.value || el.value > today()) return bad('Choose a date that is not in the future'); S.date = el.value; S.att = null; render(); };
X.attDay = d => { S.date = d; S.att = null; render(); };
X.attStep = p => { let d = S.date; for (let i = 0; i < 10; i++) { d = addDays(d, +p); if (isSchoolDay(d)) break; } if (d > today() || d < minDate()) return; S.date = d; S.att = null; render(); };
X.mark = p => {
  const [id, c] = p.split('|'); if (!S.att) return; S.att.marks[id] = c; S.att.dirty = true;
  const tr = document.querySelector('#lr-body tr[data-id="' + id + '"]'); if (tr) { tr.outerHTML = attRow(id); }
  const s = $('att-sum'); if (s) s.innerHTML = attSummaryHTML();
};
X.note = (p, el) => { if (S.att) { S.att.notes[p] = el.value; S.att.dirty = true; } };
X.markAll = () => { S.att.ids.forEach(id => { S.att.marks[id] = 'P'; }); S.att.dirty = true; render(); };
X.attSave = () => {
  const a = S.att; if (!a || !a.ids.length) return;
  if (a.date > today()) return bad('You cannot save a register for a future date');
  if (!canClass(a.classId)) return bad('That is not your class');
  const x = {}, n = {}; a.ids.forEach(id => { if (a.marks[id] !== 'P') x[id] = a.marks[id]; if (a.notes[id] && a.marks[id] !== 'P') n[id] = a.notes[id]; });
  put('att', attId(a.classId, a.date), { id: attId(a.classId, a.date), classId: a.classId, date: a.date, r: a.ids.slice(), x: x, n: n, by: me(), name: meName(), at: new Date().toISOString() });
  a.existing = true; a.dirty = false; a.at = new Date().toISOString(); a.by = meName();
  const s = scanTracing(true); const el = $('att-saved'); if (el) el.textContent = 'Saved at ' + nowHM();
  tst('Register saved');
  if (s.made) { tst(s.made + ' tracing case' + (s.made === 1 ? '' : 's') + ' opened for learners with repeated unexplained absence', 'ti-map-search'); }
  setBadge(); render();
};

/* ═════════════ weekly returns ═════════════ */
S.wk = null;
const weekStart = () => S.wk || addDays(monday(today()), -7);
function weekData(classId, wk) {
  const days = [0, 1, 2, 3, 4].map(i => addDays(wk, i)), sch = days.filter(isSchoolDay);
  const ids = []; days.forEach(d => { const x = attDoc(classId, d); if (x) x.r.forEach(id => { if (ids.indexOf(id) < 0) ids.push(id); }); });
  rosterOf(classId).forEach(l => { if (ids.indexOf(l.id) < 0) ids.push(l.id); });
  const rows = ids.map(id => learner(id)).filter(Boolean).sort((a, b) => nameKey(a).localeCompare(nameKey(b))).map(l => {
    let P = 0, L = 0, A = 0, E = 0; const codes = days.map(d => { const x = attDoc(classId, d); if (!x || x.r.indexOf(l.id) < 0) return null; const c = (x.x && x.x[l.id]) || 'P'; if (c === 'P') P++; else if (c === 'L') L++; else if (c === 'A') A++; else E++; return c; });
    const t = P + L + A + E; return { l: l, codes: codes, P: P, L: L, A: A, E: E, pct: t ? Math.round((P + L) / t * 100) : null };
  });
  const taken = sch.filter(d => attDoc(classId, d)), missing = sch.filter(d => !attDoc(classId, d) && d <= today());
  const st = classAttStats(classId, wk, addDays(wk, 4));
  return { days: days, sch: sch, rows: rows, taken: taken, missing: missing, stats: st };
}
const wkBadge = s => !s ? '<span class="bdg bn">Not submitted</span>' : s.status === 'Accepted' ? '<span class="bdg bg">Accepted</span>' : s.status === 'Returned' ? '<span class="bdg br">Returned</span>' : '<span class="bdg ba">Submitted</span>';
const codeCell = c => c == null ? '<span class="lr-note">-</span>' : `<span class="bdg ${c === 'P' ? 'bg' : c === 'L' ? 'ba' : c === 'A' ? 'br' : 'bv'}">${c}</span>`;
function weeklyHTML() {
  if (!S.classId) return noClass();
  const wk = weekStart(), d = weekData(S.classId, wk), sub = getSub('wk', wk, S.classId), c = cls(S.classId);
  const canSubmit = !sub || sub.status === 'Returned';
  return `<div class="card"><div class="ch"><div><div class="ct">Weekly attendance return</div><div class="cs">Check the week, then submit it. The records administrator accepts it or sends it back.</div></div></div>
   <div class="lr-bar">${classSelect('', S.classId, 'attClass')}<button class="btn sm" data-a="wkStep" data-p="-7"><i class="ti ti-chevron-left"></i></button>
   <input type="date" class="lr-in" value="${wk}" data-c="wkDate" title="Any date in the week"><button class="btn sm" data-a="wkStep" data-p="7"><i class="ti ti-chevron-right"></i></button>
   <strong style="font-size:12px">${nice(wk)} to ${nice(addDays(wk, 4))}</strong> ${wkBadge(sub)}</div>
   ${sub && sub.reviewNote ? `<div class="lr-note" style="background:#fef2f2;border:1px solid #fecaca;border-radius:8px;padding:7px 10px;margin-bottom:8px;color:#991b1b">Note from ${esc(sub.reviewedName || 'the administrator')}: ${esc(sub.reviewNote)}</div>` : ''}
   ${d.missing.length ? `<div class="lr-note" style="background:#fffbeb;border:1px solid #fde68a;border-radius:8px;padding:7px 10px;margin-bottom:8px;color:#92400e">No register for: ${d.missing.map(x => nice(x)).join(', ')}. Take them first (Daily register), or explain below.</div>` : ''}
   <div class="lr-wrap"><table class="lr-tbl"><thead><tr><th>Learner</th>${d.days.map(x => `<th style="text-align:center">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri'][dow(x)]} ${+x.slice(8)}</th>`).join('')}<th>Present</th></tr></thead><tbody>
   ${d.rows.map(r => `<tr><td>${esc(fullName(r.l))}</td>${r.codes.map(codeCell).map(x => `<td style="text-align:center">${x}</td>`).join('')}<td>${r.pct == null ? '-' : r.pct + '%'}</td></tr>`).join('') || `<tr><td colspan="7">${empty('No learners.')}</td></tr>`}
   </tbody><tfoot><tr><th>Class</th>${d.days.map(x => { const s = classAttStats(S.classId, x, x); return `<th style="text-align:center">${s.pct == null ? '-' : s.pct + '%'}</th>`; }).join('')}<th>${d.stats.pct == null ? '-' : d.stats.pct + '%'}</th></tr></tfoot></table></div>
   <div class="lr-note" style="margin-top:6px">${d.taken.length} of ${d.sch.length} school days recorded · ${d.stats.P} present, ${d.stats.L} late, ${d.stats.A} absent, ${d.stats.E} excused</div>
   ${canSubmit ? `<div class="fl" style="margin-top:8px"><label>Teacher's comment${d.missing.length ? ' (required: say why a register is missing)' : ' (optional)'}</label><input id="wk-note" class="lr-in" style="width:100%" value="${esc(sub ? sub.note || '' : '')}"></div>` : (sub && sub.note ? `<div class="lr-note" style="margin-top:6px">Teacher's comment: ${esc(sub.note)}</div>` : '')}
   <div style="display:flex;gap:7px;justify-content:flex-end;margin-top:10px;flex-wrap:wrap"><button class="btn" data-a="wkPrint"><i class="ti ti-printer"></i>Print</button>
   ${canSubmit ? '<button class="btn p" data-a="wkSubmit"><i class="ti ti-send"></i>Submit weekly return</button>' : ''}
   ${isAdmin() && sub && sub.status === 'Submitted' ? `<button class="btn" data-a="wkReview" data-p="Returned">Return for correction</button><button class="btn p" data-a="wkReview" data-p="Accepted">Accept</button>` : ''}</div></div>`;
}
X.wkDate = (p, el) => { if (el.value) { S.wk = monday(el.value); render(); } };
X.wkStep = p => { S.wk = addDays(weekStart(), +p); render(); };
X.wkSubmit = () => {
  const d = weekData(S.classId, weekStart()), note = ($('wk-note') || {}).value || '';
  if (d.missing.length && !note.trim()) return bad('Explain why a register is missing, or take it first');
  const st = d.stats;
  put('subs', subId('wk', weekStart(), S.classId), { id: subId('wk', weekStart(), S.classId), kind: 'wk', period: weekStart(), classId: S.classId, status: 'Submitted', by: me(), name: meName(), at: new Date().toISOString(), note: note.trim(), summary: { days: d.taken.length, of: d.sch.length, P: st.P, L: st.L, A: st.A, E: st.E, pct: st.pct } });
  tst('Weekly return submitted'); render();
};
X.wkReview = p => {
  const s = getSub('wk', weekStart(), S.classId); if (!s) return;
  let note = ''; if (p === 'Returned') { note = prompt('What needs correcting?') || ''; if (!note.trim()) return; }
  s.status = p; s.reviewNote = note; s.reviewedBy = me(); s.reviewedName = meName(); s.reviewedAt = new Date().toISOString();
  put('subs', s.id, s); tst(p === 'Accepted' ? 'Accepted' : 'Returned to the teacher'); render();
};
X.wkPrint = () => {
  const wk = weekStart(), d = weekData(S.classId, wk), c = cls(S.classId), sub = getSub('wk', wk, S.classId);
  const rows = d.rows.map((r, i) => [i + 1, esc(fullName(r.l))].concat(r.codes.map(x => x == null ? '-' : x), [r.P + r.L, r.A, r.E, r.pct == null ? '-' : r.pct + '%']));
  printPortrait('WEEKLY ATTENDANCE RETURN: ' + shortD(wk).toUpperCase() + ' TO ' + nice(addDays(wk, 4)).toUpperCase(), (c ? c.name : '').toUpperCase(),
    ptable([20, 150, 36, 36, 36, 36, 36, 40, 36, 36, 50].map((w, i) => w), ['S/N', 'LEARNER', '~MON', '~TUE', '~WED', '~THU', '~FRI', '~PRESENT', '~ABSENT', '~EXCUSED', '~%'], rows),
    'P present, L late (counts as present), A absent, E excused. ' + d.taken.length + ' of ' + d.sch.length + ' school days recorded. ' + (sub ? 'Status: ' + sub.status + '. ' : '') + (teachersOf(S.classId).length ? 'Class teacher: ' + teachersOf(S.classId).join(', ') + '.' : ''), ['Class teacher', 'Records administrator']);
};

/* ═════════════ all classes: weekly returns board (administrator) ═════════════ */
function boardHTML() {
  const wk = weekStart();
  const rows = classes().map(c => {
    const d = weekData(c.id, wk), sub = getSub('wk', wk, c.id), n = rosterOf(c.id).length;
    return `<tr><td><strong>${esc(c.name)}</strong><div class="lr-note">${esc(teachersOf(c.id).join(', ') || 'no teacher assigned')}</div></td><td>${n}</td><td>${d.taken.length}/${d.sch.length}</td><td style="min-width:100px">${d.stats.pct == null ? '-' : d.stats.pct + '%'}${pbar(d.stats.pct)}</td><td>${wkBadge(sub)}${sub && sub.note ? '<div class="lr-note">' + esc(sub.note) + '</div>' : ''}</td>
    <td style="white-space:nowrap"><button class="btn sm" data-a="boardOpen" data-p="${c.id}">Open</button>${sub && sub.status === 'Submitted' ? ` <button class="btn sm p" data-a="boardAccept" data-p="${c.id}">Accept</button>` : ''}</td></tr>`;
  }).join('');
  return `<div class="card"><div class="ch"><div><div class="ct">Weekly returns: all classes</div><div class="cs">Which classes have taken their registers and submitted their weekly return.</div></div></div>
  <div class="lr-bar"><button class="btn sm" data-a="wkStep" data-p="-7"><i class="ti ti-chevron-left"></i></button><input type="date" class="lr-in" value="${wk}" data-c="wkDate"><button class="btn sm" data-a="wkStep" data-p="7"><i class="ti ti-chevron-right"></i></button><strong style="font-size:12px">${nice(wk)} to ${nice(addDays(wk, 4))}</strong>
  <button class="btn sm" data-a="boardPrint" style="margin-left:auto"><i class="ti ti-printer"></i>Print</button></div>
  <div class="lr-wrap"><table class="lr-tbl"><thead><tr><th>Class</th><th>Learners</th><th>Registers taken</th><th>Attendance</th><th>Return</th><th></th></tr></thead><tbody>${rows || `<tr><td colspan="6">${empty('No classes yet.')}</td></tr>`}</tbody></table></div></div>`;
}
X.boardOpen = id => { S.classId = id; S.sub.att = 'weekly'; render(); };
X.boardAccept = id => { const s = getSub('wk', weekStart(), id); if (!s) return; s.status = 'Accepted'; s.reviewedBy = me(); s.reviewedName = meName(); s.reviewedAt = new Date().toISOString(); s.reviewNote = ''; put('subs', s.id, s); tst('Accepted'); render(); };
X.boardPrint = () => {
  const wk = weekStart();
  const rows = classes().map((c, i) => { const d = weekData(c.id, wk), sub = getSub('wk', wk, c.id); return [i + 1, esc(c.name), esc(teachersOf(c.id).join(', ')), rosterOf(c.id).length, d.taken.length + '/' + d.sch.length, d.stats.pct == null ? '-' : d.stats.pct + '%', sub ? sub.status : 'Not submitted']; });
  printPortrait('WEEKLY ATTENDANCE RETURNS: ' + shortD(wk).toUpperCase() + ' TO ' + nice(addDays(wk, 4)).toUpperCase(), 'ALL CLASSES', ptable([20, 120, 130, 40, 70, 50, 90], ['S/N', 'CLASS', 'TEACHER', '~LEARNERS', '~REGISTERS', '~PRESENT', 'RETURN'], rows), 'Registers taken / school days in the week.', ['Records administrator']);
};

TAB.att = function () {
  defaultsFromCalendar();
  const sub = attSub(), a = isAdmin();
  const btn = (k, t) => `<button class="btn sm${sub === k ? ' p' : ''}" data-a="attSub" data-p="${k}">${t}</button>`;
  return `<div style="display:flex;gap:6px;margin-bottom:10px;flex-wrap:wrap">${btn('daily', 'Daily register')}${btn('weekly', 'Weekly return')}${a ? btn('board', 'All classes') : ''}</div>` + (sub === 'weekly' ? weeklyHTML() : sub === 'board' && a ? boardHTML() : dailyHTML());
};
X.attSub = p => { S.sub.att = p; if (p === 'weekly' || p === 'board') S.wk = S.wk || addDays(monday(today()), -7); render(); };
