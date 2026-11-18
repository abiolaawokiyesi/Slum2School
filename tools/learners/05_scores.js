/* ═══════════════════════════════════════════════════════════════════════════
   Learner Records · broadsheet (scores, grades, levels) and comparative progress analysis
   ═══════════════════════════════════════════════════════════════════════════ */
const ABBR = { 'english language': 'Eng', 'mathematics': 'Maths', 'basic science and technology': 'BST', 'basic science': 'B.Sci', 'basic technology': 'B.Tech', 'social studies': 'Soc.St', 'civic education': 'Civic', 'religious studies': 'Rel.St', 'computer studies': 'Comp', 'cultural and creative arts': 'CCA', 'physical and health education': 'PHE', 'nigerian language': 'Nig.Lang', 'business studies': 'Bus.St', 'agricultural science': 'Agric', 'home economics': 'Home Ec', 'french': 'French', 'biology': 'Bio', 'chemistry': 'Chem', 'physics': 'Phy', 'economics': 'Econ', 'government': 'Govt', 'literature in english': 'Lit', 'further mathematics': 'F.Maths', 'geography': 'Geo', 'financial accounting': 'F.Acc', 'commerce': 'Comm', 'data processing': 'Data P', 'numeracy': 'Num', 'literacy': 'Lit', 'phonics': 'Phon', 'social habits': 'Soc.Hab', 'health habits': 'Hlth.Hab', 'creative arts': 'C.Arts', 'rhymes and songs': 'Rhymes' };
const abbr = s => ABBR[lc(s)] || (String(s).length > 8 ? String(s).slice(0, 7) + '.' : s);
const gradeBadge = b => b ? `<span class="bdg ${b.grade === 'A' || b.grade === 'B' ? 'bg' : b.grade === 'C' || b.grade === 'D' ? 'bb' : b.grade === 'E' ? 'ba' : 'br'}">${esc(b.grade)}</span>` : '';
const allSessions = () => { const s = {}; s[CFG().calendar.session] = 1; list('scores').forEach(r => { s[r.session] = 1; }); return Object.keys(s).sort().reverse(); };
const sessSelect = (cur, c) => `<select class="lr-in" data-c="${c}">${allSessions().map(s => `<option${s === cur ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select>`;
const termSelect = (cur, c) => `<select class="lr-in" data-c="${c}">${[1, 2, 3].map(t => `<option value="${t}"${+cur === t ? ' selected' : ''}>Term ${t}</option>`).join('')}</select>`;
const lockOf = (classId, session, term) => getSub('lock', session + '|T' + term, classId);

/* ═════════════ broadsheet ═════════════ */
S.subjFocus = '';
function sheetCells(r, subjects, focus) {
  const calc = r.calc, id = r.l.id, cm = CFG().caMax, em = CFG().examMax, lock = lockOf(S.classId, S.session, S.term) && !isAdmin();
  let out = '';
  subjects.forEach((sub, i) => {
    if (focus && sub !== focus) return;
    const v = (r.rec.s && r.rec.s[sub]) || [], c = calc.subs[sub];
    out += `<td style="padding:3px"><input class="lr-sc" data-c="score" data-p="${esc(id)}|${i}|0" data-max="${cm}" value="${v[0] == null ? '' : v[0]}" ${lock ? 'disabled' : ''} inputmode="decimal"></td>
      <td style="padding:3px"><input class="lr-sc" data-c="score" data-p="${esc(id)}|${i}|1" data-max="${em}" value="${v[1] == null ? '' : v[1]}" ${lock ? 'disabled' : ''} inputmode="decimal"></td>
      <td data-cell="${esc(id)}|t${i}" style="text-align:center;font-weight:600">${c ? c.tot + ' ' + (c.band ? c.band.grade : '') : ''}</td>`;
  });
  return out;
}
function summaryCells(r) {
  const c = r.calc, id = r.l.id;
  return `<td data-cell="${esc(id)}|total" style="text-align:center">${c.n ? r1(c.total) : ''}</td><td data-cell="${esc(id)}|avg" style="text-align:center;font-weight:700">${c.avg == null ? '' : c.avg}</td><td data-cell="${esc(id)}|grade" style="text-align:center">${gradeBadge(c.band)}</td><td data-cell="${esc(id)}|level" style="white-space:nowrap">${c.band ? esc(c.band.level) : ''}</td><td data-cell="${esc(id)}|pos" style="text-align:center">${r.pos ? ordinal(r.pos) : ''}</td>`;
}
function sheetHTML() {
  const bs = classBroadsheet(S.classId, S.session, S.term), focus = S.subjFocus && bs.subjects.indexOf(S.subjFocus) >= 0 ? S.subjFocus : '';
  const cm = CFG().caMax, em = CFG().examMax, shown = bs.subjects.filter(s => !focus || s === focus);
  const head1 = shown.map(s => `<th colspan="3" style="text-align:center">${esc(s)}</th>`).join('');
  const head2 = shown.map(() => `<th style="text-align:center">CA ${cm}</th><th style="text-align:center">Exam ${em}</th><th style="text-align:center">Total</th>`).join('');
  const body = bs.rows.map((r, n) => `<tr data-id="${esc(r.l.id)}"><td style="white-space:nowrap;min-width:150px"><span class="lr-note">${n + 1}.</span> ${esc(fullName(r.l))}</td>${sheetCells(r, bs.subjects, focus)}${summaryCells(r)}</tr>`).join('');
  return `<div class="lr-wrap" style="max-height:70vh"><table class="lr-tbl lr-sticky" id="lr-sheet"><thead><tr><th rowspan="2">Learner</th>${head1}<th rowspan="2">Total</th><th rowspan="2">Average</th><th rowspan="2">Grade</th><th rowspan="2">Academic level</th><th rowspan="2">Position</th></tr><tr>${head2}</tr></thead><tbody>${body}</tbody>
   <tfoot id="lr-foot">${footHTML(bs, focus)}</tfoot></table></div>`;
}
function footHTML(bs, focus) {
  const stat = fn => bs.subjects.map((s, i) => { if (focus && s !== focus) return ''; const t = bs.rows.map(r => r.calc.subs[s]).filter(Boolean).map(c => c.tot); return `<th colspan="3" style="text-align:center">${t.length ? fn(t) : '-'}</th>`; }).join('');
  const avgs = bs.rows.filter(r => r.calc.avg != null).map(r => r.calc.avg);
  const pm = CFG().passMark;
  const mk = (label, fn, tail) => `<tr><th>${label}</th>${stat(fn)}<th colspan="5" style="text-align:left">${tail}</th></tr>`;
  return mk('Class average', t => r1(t.reduce((a, b) => a + b, 0) / t.length), avgs.length ? 'Overall ' + r1(avgs.reduce((a, b) => a + b, 0) / avgs.length) : '-') +
    mk('Highest', t => Math.max.apply(null, t), avgs.length ? Math.max.apply(null, avgs) : '-') +
    mk('Lowest', t => Math.min.apply(null, t), avgs.length ? Math.min.apply(null, avgs) : '-') +
    mk('Pass rate (' + pm + '+)', t => Math.round(t.filter(x => x >= pm).length / t.length * 100) + '%', avgs.length ? Math.round(avgs.filter(x => x >= pm).length / avgs.length * 100) + '%' : '-');
}
function gradeSummary(bs) {
  const dist = {}; CFG().bands.forEach(b => { dist[b.grade] = 0; });
  bs.rows.forEach(r => { if (r.calc.band) dist[r.calc.band.grade]++; });
  return CFG().bands.map(b => `<span class="lr-chip"><strong>${esc(b.grade)}</strong> ${esc(b.level)}: ${dist[b.grade]}</span>`).join('');
}
function bandKey() { return CFG().bands.slice().sort((a, b) => b.min - a.min).map(b => b.grade + ' ' + b.min + '+ ' + b.remark).join(' · '); }
TAB.sc = function () {
  if (!S.classId) return noClass();
  const c = cls(S.classId), bs = classBroadsheet(S.classId, S.session, S.term), lock = lockOf(S.classId, S.session, S.term);
  const subs = bs.subjects;
  return `<div class="card"><div class="ch"><div><div class="ct">Broadsheet</div><div class="cs">Key in every learner's score for every subject. Totals, grades, academic level and class position work themselves out.</div></div></div>
   <div class="lr-bar">${classSelect('', S.classId, 'scClass')}${sessSelect(S.session, 'scSess')}${termSelect(S.term, 'scTerm')}
    <select class="lr-in" data-c="scSubj"><option value="">All subjects</option>${subs.map(s => `<option${S.subjFocus === s ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select>
    <button class="btn sm" data-a="scPrint" style="margin-left:auto"><i class="ti ti-printer"></i>Print</button>${isAdmin() ? `<button class="btn sm" data-a="scLock">${lock ? '<i class="ti ti-lock-open"></i>Unlock scores' : '<i class="ti ti-lock"></i>Lock scores'}</button>` : ''}</div>
   ${lock ? `<div class="lr-note" style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:8px;padding:7px 10px;margin-bottom:8px;color:#1e40af">These scores were locked by ${esc(lock.name || 'HR')} on ${nice(lock.at)}. ${isAdmin() ? 'As an administrator you can still edit them.' : 'Ask HR to unlock them to make a change.'}</div>` : ''}
   ${bs.rows.length ? `<div id="lr-gsum" style="margin-bottom:8px">${gradeSummary(bs)}</div>${sheetHTML()}<div class="lr-note" style="margin-top:6px">Maximum marks: CA ${CFG().caMax}, Exam ${CFG().examMax}. Leave a subject blank if the learner does not take it. Scores save as you type. ${bandKey()}</div>` : empty('No active learners in this class.')}</div>`;
};
AFTER.sc = function () {
  const t = $('lr-sheet'); if (!t) return;
  t.addEventListener('keydown', e => {
    if (!/^(Enter|ArrowDown|ArrowUp)$/.test(e.key) || !e.target.classList.contains('lr-sc')) return;
    e.preventDefault(); const td = e.target.closest('td'), tr = td.parentElement, idx = [...tr.children].indexOf(td);
    const next = e.key === 'ArrowUp' ? tr.previousElementSibling : tr.nextElementSibling; if (next && next.children[idx]) { const i = next.children[idx].querySelector('input'); if (i) { i.focus(); i.select(); } }
  });
};
X.scClass = (p, el) => { S.classId = el.value; S.subjFocus = ''; render(); };
X.scSess = (p, el) => { S.session = el.value; render(); };
X.scTerm = (p, el) => { S.term = +el.value; render(); };
X.scSubj = (p, el) => { S.subjFocus = el.value; render(); };
X.score = (p, el) => {
  const [id, i, f] = p.split('|'), c = cls(S.classId), subjects = subjectsFor(c.level), sub = subjects[+i];
  if (!canClass(S.classId)) return bad('Not your class');
  if (lockOf(S.classId, S.session, S.term) && !isAdmin()) return bad('These scores are locked');
  const max = +el.dataset.max, v = num(el.value);
  if (el.value !== '' && (v == null || v < 0 || v > max)) { el.classList.add('bad'); return bad('Enter a number from 0 to ' + max); }
  el.classList.remove('bad');
  const key = scId(S.session, S.term, id), rec = scoreRec(S.session, S.term, id) || { id: key, session: S.session, term: S.term, learnerId: id, s: {} };
  rec.classId = S.classId; rec.level = c.level; rec.className = c.name; rec.by = me(); rec.at = new Date().toISOString();
  const cur = (rec.s[sub] || [null, null]).slice(); cur[+f] = v; if (cur[0] == null && cur[1] == null) delete rec.s[sub]; else rec.s[sub] = cur;
  put('scores', key, rec);
  refreshSheet();
};
function refreshSheet() {
  const bs = classBroadsheet(S.classId, S.session, S.term), focus = S.subjFocus && bs.subjects.indexOf(S.subjFocus) >= 0 ? S.subjFocus : '';
  const set = (k, html) => { const e = document.querySelector('#lr-sheet [data-cell="' + k + '"]'); if (e) e.innerHTML = html; };
  bs.rows.forEach(r => {
    const id = r.l.id, c = r.calc;
    bs.subjects.forEach((s, i) => { const x = c.subs[s]; set(id + '|t' + i, x ? x.tot + ' ' + (x.band ? x.band.grade : '') : ''); });
    set(id + '|total', c.n ? String(r1(c.total)) : ''); set(id + '|avg', c.avg == null ? '' : String(c.avg)); set(id + '|grade', gradeBadge(c.band)); set(id + '|level', c.band ? esc(c.band.level) : ''); set(id + '|pos', r.pos ? ordinal(r.pos) : '');
  });
  const f = $('lr-foot'); if (f) f.innerHTML = footHTML(bs, focus);
  const g = $('lr-gsum'); if (g) g.innerHTML = gradeSummary(bs);
}
X.scLock = () => {
  const lock = lockOf(S.classId, S.session, S.term), id = subId('lock', S.session + '|T' + S.term, S.classId);
  if (lock) { remove('subs', id); tst('Unlocked'); } else { put('subs', id, { id: id, kind: 'lock', period: S.session + '|T' + S.term, classId: S.classId, status: 'Locked', by: me(), name: meName(), at: new Date().toISOString() }); audit('Locked scores', S.classId, S.session + ' T' + S.term); tst('Scores locked', 'ti-lock'); }
  render();
};
X.scPrint = () => {
  const bs = classBroadsheet(S.classId, S.session, S.term), c = cls(S.classId), n = bs.subjects.length;
  const subW = Math.max(22, Math.min(40, Math.floor(500 / Math.max(1, n))));
  const widths = [16, 112].concat(bs.subjects.map(() => subW), [30, 28, 24, 64, 28]);
  const heads = ['S/N', 'LEARNER'].concat(bs.subjects.map(s => '~' + abbr(s).toUpperCase()), ['~TOTAL', '~AVG', '~GRD', 'LEVEL', '~POS']);
  const rows = bs.rows.map((r, i) => [i + 1, esc(fullName(r.l))].concat(bs.subjects.map(s => { const x = r.calc.subs[s]; return x ? x.tot : ''; }), [r.calc.n ? r1(r.calc.total) : '', r.calc.avg == null ? '' : r.calc.avg, r.calc.band ? r.calc.band.grade : '', r.calc.band ? esc(r.calc.band.level) : '', r.pos ? ordinal(r.pos) : '']));
  const avgRow = ['', '<strong>Class average</strong>'].concat(bs.subjects.map(s => { const t = bs.rows.map(r => r.calc.subs[s]).filter(Boolean).map(x => x.tot); return t.length ? '<strong>' + r1(t.reduce((a, b) => a + b, 0) / t.length) + '</strong>' : ''; }), ['', '', '', '', '']);
  const legend = bs.subjects.map(s => abbr(s) + ' = ' + s).join('; ');
  printLandscape('BROADSHEET: ' + (c ? c.name : '').toUpperCase() + ', ' + S.session + ', TERM ' + S.term, 'Scores out of 100 (CA ' + CFG().caMax + ' + Exam ' + CFG().examMax + ')', ptable(widths, heads, rows.concat([avgRow]), 'bsh'), legend + '. Grades: ' + bandKey() + '.', ['Class teacher', 'Head of Education', 'Executive Director']);
};

/* ═════════════ comparative progress ═════════════ */
S.pg = { mode: 'class', base: 'prev', lid: '' };
function compareClass() {
  const bs = classBroadsheet(S.classId, S.session, S.term), out = [];
  bs.rows.forEach(r => {
    const cur = r.calc, bRec = baselineFor(r.l.id, S.session, S.term, S.pg.base);
    const bc = bRec ? calcRec(bRec) : null;
    let up = 0, down = 0, same = 0;
    if (bc) Object.keys(cur.subs).forEach(s => { if (bc.subs[s]) { const d = cur.subs[s].tot - bc.subs[s].tot; if (d > 1) up++; else if (d < -1) down++; else same++; } });
    out.push({ l: r.l, cur: cur, base: bc, bRec: bRec, delta: (cur.avg != null && bc && bc.avg != null) ? r1(cur.avg - bc.avg) : null, up: up, down: down, same: same });
  });
  return out;
}
const arrow = d => d == null ? '<span class="lr-note">no baseline</span>' : d > 1 ? `<span style="color:var(--gn);font-weight:700">▲ +${d}</span>` : d < -1 ? `<span style="color:var(--rd);font-weight:700">▼ ${d}</span>` : `<span style="color:var(--gr)">● ${d >= 0 ? '+' : ''}${d}</span>`;
const trendWord = d => d == null ? 'No earlier record' : d > 1 ? 'Improved' : d < -1 ? 'Declined' : 'Steady';
function progClassHTML() {
  if (!S.classId) return noClass();
  const rows = compareClass(), both = rows.filter(r => r.delta != null);
  const nowAvg = both.length ? r1(both.reduce((a, r) => a + r.cur.avg, 0) / both.length) : null, thenAvg = both.length ? r1(both.reduce((a, r) => a + r.base.avg, 0) / both.length) : null;
  const imp = both.filter(r => r.delta > 1).length, dec = both.filter(r => r.delta < -1).length, st = both.length - imp - dec;
  const bn = S.pg.base === 'prev' ? 'the previous term' : 'the same term last session';
  const subjRows = subjectsFor(cls(S.classId).level).map(s => {
    const pairs = rows.filter(r => r.cur.subs[s] && r.base && r.base.subs[s]);
    if (!pairs.length) return '';
    const a = r1(pairs.reduce((x, r) => x + r.cur.subs[s].tot, 0) / pairs.length), b = r1(pairs.reduce((x, r) => x + r.base.subs[s].tot, 0) / pairs.length);
    return `<tr><td>${esc(s)}</td><td>${pairs.length}</td><td>${b}</td><td>${a}</td><td>${arrow(r1(a - b))}</td></tr>`;
  }).join('');
  return `<div class="lr-bar">${classSelect('', S.classId, 'pgClass')}${sessSelect(S.session, 'scSess')}${termSelect(S.term, 'scTerm')}
    <select class="lr-in" data-c="pgBase"><option value="prev"${S.pg.base === 'prev' ? ' selected' : ''}>Compare with the previous term</option><option value="lastyear"${S.pg.base === 'lastyear' ? ' selected' : ''}>Compare with the same term last session (previous class)</option></select>
    <button class="btn sm" data-a="pgPrint" style="margin-left:auto"><i class="ti ti-printer"></i>Print</button></div>
   <div class="lr-kpis"><div class="lr-kpi"><b>${thenAvg == null ? '-' : thenAvg}</b><span>Average then (${S.pg.base === 'prev' ? 'previous term' : 'last session'})</span></div><div class="lr-kpi"><b>${nowAvg == null ? '-' : nowAvg}</b><span>Average now</span></div>
   <div class="lr-kpi"><b style="color:var(--gn)">${imp}</b><span>Improved</span></div><div class="lr-kpi"><b>${st}</b><span>Steady (within 1 mark)</span></div><div class="lr-kpi"><b style="color:var(--rd)">${dec}</b><span>Declined</span></div><div class="lr-kpi"><b>${rows.length - both.length}</b><span>No earlier record</span></div></div>
   ${both.length ? `<div class="card"><div class="ch"><div class="ct">Learner by learner, compared with ${bn}</div></div><div class="lr-wrap"><table class="lr-tbl"><thead><tr><th>Learner</th><th>Earlier class</th><th>Then</th><th>Now (${esc(className(S.classId))})</th><th style="min-width:130px">Change</th><th>Level now</th><th>Subjects up / down</th><th>Trend</th></tr></thead><tbody>
   ${rows.map(r => `<tr><td>${esc(fullName(r.l))}</td><td>${r.bRec ? esc(r.bRec.className || className(r.bRec.classId)) + '<div class="lr-note">' + esc(r.bRec.session) + ' T' + r.bRec.term + '</div>' : '-'}</td><td>${r.base && r.base.avg != null ? r.base.avg + ' ' + gradeBadge(r.base.band) : '-'}</td><td>${r.cur.avg != null ? '<strong>' + r.cur.avg + '</strong> ' + gradeBadge(r.cur.band) : '-'}</td>
   <td>${arrow(r.delta)}${r.delta != null ? `<div style="display:flex;gap:2px;margin-top:3px"><div class="lr-pbar" style="flex:1"><i style="width:${r.base.avg}%;background:#94a3b8"></i></div><div class="lr-pbar" style="flex:1"><i style="width:${r.cur.avg}%"></i></div></div>` : ''}</td><td>${r.cur.band ? esc(r.cur.band.level) : '-'}</td><td>${r.base ? '<span style="color:var(--gn)">' + r.up + '▲</span> <span style="color:var(--rd)">' + r.down + '▼</span>' : '-'}</td><td>${trendWord(r.delta)}</td></tr>`).join('')}</tbody></table></div></div>
   <div class="card"><div class="ch"><div class="ct">Subject by subject (learners with both records)</div></div><div class="lr-wrap"><table class="lr-tbl"><thead><tr><th>Subject</th><th>Learners</th><th>Class average then</th><th>Class average now</th><th>Change</th></tr></thead><tbody>${subjRows || '<tr><td colspan="5">' + empty('No subject has scores in both periods.') + '</td></tr>'}</tbody></table></div></div>` : `<div class="card">${empty('There are no earlier scores to compare with yet. Key in scores for the earlier term or session on the Broadsheet tab (choose that term), then come back.')}</div>`}`;
}
function progLearnerHTML() {
  const ls = visibleLearners().sort((a, b) => nameKey(a).localeCompare(nameKey(b)));
  if (!S.pg.lid || !learner(S.pg.lid)) S.pg.lid = (ls.find(l => l.classId === S.classId) || ls[0] || {}).id || '';
  const l = learner(S.pg.lid);
  const recs = l ? learnerTerms(l.id) : [], calcs = recs.map(r => calcRec(r));
  const subjSet = []; recs.forEach(r => Object.keys(r.s || {}).forEach(s => { if (subjSet.indexOf(s) < 0) subjSet.push(s); }));
  return `<div class="lr-bar"><select class="lr-in" data-c="pgLearner" style="min-width:240px">${ls.map(x => `<option value="${esc(x.id)}"${x.id === S.pg.lid ? ' selected' : ''}>${esc(fullName(x))} · ${esc(className(x.classId))}</option>`).join('')}</select>${l ? '<button class="btn sm" data-a="pgPrintL" style="margin-left:auto"><i class="ti ti-printer"></i>Print</button>' : ''}</div>
  ${!l ? empty('No learners yet.') : !recs.length ? `<div class="card">${empty('No scores recorded for ' + esc(fullName(l)) + ' yet.')}</div>` : `<div class="card"><div class="ch"><div><div class="ct">${esc(fullName(l))}</div><div class="cs">${esc(l.id)} · every term on record, with the class they were in</div></div></div>
  <div class="lr-wrap"><table class="lr-tbl"><thead><tr><th>Session</th><th>Term</th><th>Class</th><th>Average</th><th>Grade</th><th>Academic level</th><th style="min-width:120px">Change</th></tr></thead><tbody>
  ${recs.map((r, i) => { const c = calcs[i], d = i && c.avg != null && calcs[i - 1].avg != null ? r1(c.avg - calcs[i - 1].avg) : null; return `<tr><td>${esc(r.session)}</td><td>${r.term}</td><td>${esc(r.className || className(r.classId))}</td><td><strong>${c.avg == null ? '-' : c.avg}</strong></td><td>${gradeBadge(c.band)}</td><td>${c.band ? esc(c.band.level) : '-'}</td><td>${i ? arrow(d) : '<span class="lr-note">first record</span>'}${c.avg != null ? `<div class="lr-pbar" style="margin-top:3px"><i style="width:${c.avg}%"></i></div>` : ''}</td></tr>`; }).join('')}</tbody></table></div></div>
  <div class="card"><div class="ch"><div class="ct">Subjects over time (total out of 100)</div></div><div class="lr-wrap"><table class="lr-tbl"><thead><tr><th>Subject</th>${recs.map(r => `<th style="text-align:center">${esc(r.session.slice(2, 4) + '/' + r.session.slice(7))} T${r.term}</th>`).join('')}</tr></thead><tbody>
  ${subjSet.map(s => `<tr><td>${esc(s)}</td>${calcs.map((c, i) => { const x = c.subs[s], pv = i ? calcs[i - 1].subs[s] : null; const d = x && pv ? x.tot - pv.tot : null; return `<td style="text-align:center">${x ? x.tot : '-'}${d != null && Math.abs(d) > 1 ? ` <span style="font-size:10px;color:${d > 0 ? 'var(--gn)' : 'var(--rd)'}">${d > 0 ? '▲' : '▼'}${Math.abs(d)}</span>` : ''}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div></div>`}`;
}
TAB.prog = function () {
  const m = S.pg.mode, btn = (k, t) => `<button class="btn sm${m === k ? ' p' : ''}" data-a="pgMode" data-p="${k}">${t}</button>`;
  return `<div class="card"><div class="ch"><div><div class="ct">Progress and comparison</div><div class="cs">How learners and classes are doing now compared with their previous class or term.</div></div></div><div style="display:flex;gap:6px;margin-bottom:10px">${btn('class', 'By class')}${btn('learner', 'By learner')}</div>${m === 'class' ? progClassHTML() : progLearnerHTML()}</div>`;
};
X.pgMode = p => { S.pg.mode = p; render(); };
X.pgClass = (p, el) => { S.classId = el.value; render(); };
X.pgBase = (p, el) => { S.pg.base = el.value; render(); };
X.pgLearner = (p, el) => { S.pg.lid = el.value; render(); };
X.pgPrint = () => {
  const rows = compareClass(), c = cls(S.classId);
  const body = rows.map((r, i) => [i + 1, esc(fullName(r.l)), r.bRec ? esc(r.bRec.className || '') + ' ' + esc(r.bRec.session.slice(2, 4) + '/' + r.bRec.session.slice(7)) + ' T' + r.bRec.term : '-', r.base && r.base.avg != null ? r.base.avg + ' ' + r.base.band.grade : '-', r.cur.avg != null ? r.cur.avg + ' ' + r.cur.band.grade : '-', r.delta == null ? '-' : (r.delta > 0 ? '+' : '') + r.delta, r.cur.band ? esc(r.cur.band.level) : '-', trendWord(r.delta)]);
  const both = rows.filter(r => r.delta != null), now = both.length ? r1(both.reduce((a, r) => a + r.cur.avg, 0) / both.length) : '-', then = both.length ? r1(both.reduce((a, r) => a + r.base.avg, 0) / both.length) : '-';
  printPortrait('PROGRESS REPORT: ' + (c ? c.name : '').toUpperCase() + ', ' + S.session + ' TERM ' + S.term, S.pg.base === 'prev' ? 'COMPARED WITH THE PREVIOUS TERM' : 'COMPARED WITH THE SAME TERM LAST SESSION',
    ptable([20, 120, 90, 46, 46, 36, 90, 70], ['S/N', 'LEARNER', 'EARLIER CLASS', '~THEN', '~NOW', '~CHANGE', 'ACADEMIC LEVEL', 'TREND'], body),
    'Class average then ' + then + ', now ' + now + ' (learners with both records). ' + both.filter(r => r.delta > 1).length + ' improved, ' + both.filter(r => r.delta < -1).length + ' declined. Change within 1 mark is steady.', ['Class teacher', 'Head of Education']);
};
X.pgPrintL = () => {
  const l = learner(S.pg.lid); if (!l) return;
  const recs = learnerTerms(l.id), calcs = recs.map(r => calcRec(r));
  const rows = recs.map((r, i) => { const c = calcs[i], d = i && c.avg != null && calcs[i - 1].avg != null ? r1(c.avg - calcs[i - 1].avg) : null; return [i + 1, esc(r.session), r.term, esc(r.className || className(r.classId)), c.avg == null ? '-' : c.avg, c.band ? c.band.grade : '-', c.band ? esc(c.band.level) : '-', d == null ? '-' : (d > 0 ? '+' : '') + d]; });
  printPortrait('ACADEMIC PROGRESS: ' + fullName(l).toUpperCase(), l.id, ptable([20, 70, 36, 120, 46, 36, 120, 50], ['S/N', 'SESSION', '~TERM', 'CLASS', '~AVERAGE', '~GRADE', 'ACADEMIC LEVEL', '~CHANGE'], rows), 'Average of all subjects taken that term, out of 100.', ['Class teacher', 'Head of Education']);
};
