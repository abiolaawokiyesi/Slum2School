/* ═══════════════════════════════════════════════════════════════════════════
   Learner Records · broadsheet (CA x4 + exam), score templates, upload, grading, comparison
   Scores are entered by the Head teacher or the Education and Innovation Manager (set by the Super Admin).
   ═══════════════════════════════════════════════════════════════════════════ */
const ABBR = { 'english language': 'Eng', 'mathematics': 'Maths', 'basic science and technology': 'BST', 'basic science': 'B.Sci', 'basic technology': 'B.Tech', 'social studies': 'Soc.St', 'civic education': 'Civic', 'religious studies': 'Rel.St', 'computer studies': 'Comp', 'cultural and creative arts': 'CCA', 'physical and health education': 'PHE', 'nigerian language': 'Nig.Lang', 'business studies': 'Bus.St', 'agricultural science': 'Agric', 'home economics': 'Home Ec', 'french': 'French', 'biology': 'Bio', 'chemistry': 'Chem', 'physics': 'Phy', 'economics': 'Econ', 'government': 'Govt', 'literature in english': 'Lit', 'further mathematics': 'F.Maths', 'geography': 'Geo', 'financial accounting': 'F.Acc', 'commerce': 'Comm', 'data processing': 'Data P', 'numeracy': 'Num', 'literacy': 'Lit', 'phonics': 'Phon', 'social habits': 'Soc.Hab', 'health habits': 'Hlth.Hab', 'creative arts': 'C.Arts', 'rhymes and songs': 'Rhymes' };
const abbr = s => ABBR[lc(s)] || (String(s).length > 8 ? String(s).slice(0, 7) + '.' : s);
const gradeBadge = b => b ? `<span class="bdg ${b.grade === 'A' || b.grade === 'B' ? 'bg' : b.grade === 'C' || b.grade === 'D' ? 'bb' : b.grade === 'E' ? 'ba' : 'br'}">${esc(b.grade)}</span>` : '';
const allSessions = () => { const s = {}; s[CFG().calendar.session] = 1; list('scores').forEach(r => { s[r.session] = 1; }); return Object.keys(s).sort().reverse(); };
const sessSelect = (cur, c) => `<select class="lr-in" data-c="${c}">${allSessions().map(s => `<option${s === cur ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select>`;
const termSelect = (cur, c) => `<select class="lr-in" data-c="${c}">${[1, 2, 3].map(t => `<option value="${t}"${+cur === t ? ' selected' : ''}>Term ${t}</option>`).join('')}</select>`;
const perSelect = (cur, c) => `<select class="lr-in" data-c="${c}">${Object.keys(PERIODS).map(p => `<option value="${p}"${cur === p ? ' selected' : ''}>${PERIODS[p]}</option>`).join('')}</select>`;
const lockKey = () => S.session + '|T' + S.term + S.per;
const lockOf = classId => getSub('lock', lockKey(), classId);
S.per = S.per || 'E'; S.subjFocus = '';
const pctShow = x => x == null ? '' : (x % 1 ? x.toFixed(1) : x);

/* ═════════════ broadsheet ═════════════ */
function focusSubject(subjects) {
  if (S.subjFocus && subjects.indexOf(S.subjFocus) >= 0) return S.subjFocus;
  return canScores() ? subjects[0] : '';
}
function entryCells(r, subjects, focus, ro) {
  const id = r.l.id, i = subjects.indexOf(focus), v = (r.rec.s && r.rec.s[focus]) || [], c = r.calc.subs[focus];
  let out = '';
  for (let k = 0; k < 5; k++) out += `<td style="padding:3px;text-align:center">${ro ? `<span>${v[k] == null ? '' : v[k]}</span>` : `<input class="lr-sc" data-c="score" data-p="${esc(id)}|${i}|${k}" data-max="${compMax(k)}" value="${v[k] == null ? '' : v[k]}" inputmode="decimal">`}</td>`;
  return out + `<td data-cell="${esc(id)}|sub" style="text-align:center;font-weight:600">${c ? pctShow(c.raw) + '/' + c.max + ' ' + (c.band ? c.band.grade : '') : ''}</td>`;
}
function summaryCells(r) {
  const c = r.calc, id = r.l.id;
  return `<td data-cell="${esc(id)}|avg" style="text-align:center;font-weight:700">${c.avg == null ? '' : c.avg}</td><td data-cell="${esc(id)}|grade" style="text-align:center">${gradeBadge(c.band)}</td><td data-cell="${esc(id)}|level" style="white-space:nowrap">${c.band ? esc(c.band.level) : ''}</td><td data-cell="${esc(id)}|pos" style="text-align:center">${r.pos ? ordinal(r.pos) : ''}</td>`;
}
function sheetHTML() {
  const bs = classBroadsheet(S.classId, S.session, S.term, S.per), focus = focusSubject(bs.subjects), lk = lockOf(S.classId) && !isSuper(), ro = !canScores() || lk;
  let head, body;
  if (focus) {
    head = `<tr><th>Learner</th>${COMPS.map((c, k) => `<th style="text-align:center">${c}<div class="lr-note">max ${compMax(k)}</div></th>`).join('')}<th>${esc(focus)}</th><th>Average</th><th>Grade</th><th>Level</th><th>Position</th></tr>`;
    body = bs.rows.map((r, n) => `<tr data-id="${esc(r.l.id)}"><td style="white-space:nowrap;min-width:150px"><span class="lr-note">${n + 1}.</span> ${esc(fullName(r.l))}</td>${entryCells(r, bs.subjects, focus, ro)}${summaryCells(r)}</tr>`).join('');
  } else {
    head = `<tr><th>Learner</th>${bs.subjects.map(s => `<th style="text-align:center" title="${esc(s)}">${esc(abbr(s))}</th>`).join('')}<th>Average</th><th>Grade</th><th>Level</th><th>Position</th></tr>`;
    body = bs.rows.map((r, n) => `<tr data-id="${esc(r.l.id)}"><td style="white-space:nowrap;min-width:150px"><span class="lr-note">${n + 1}.</span> ${esc(fullName(r.l))}</td>${bs.subjects.map(s => { const c = r.calc.subs[s]; return `<td style="text-align:center">${c ? pctShow(c.pct) : ''}</td>`; }).join('')}${summaryCells(r)}</tr>`).join('');
  }
  return `<div class="lr-wrap" style="max-height:70vh"><table class="lr-tbl lr-sticky" id="lr-sheet"><thead>${head}</thead><tbody>${body}</tbody></table></div>`;
}
function gradeSummary(bs) {
  const dist = {}; CFG().bands.forEach(b => { dist[b.grade] = 0; });
  bs.rows.forEach(r => { if (r.calc.band) dist[r.calc.band.grade]++; });
  return CFG().bands.map(b => `<span class="lr-chip"><strong>${esc(b.grade)}</strong> ${esc(b.level)}: ${dist[b.grade]}</span>`).join('');
}
const bandKey = () => CFG().bands.slice().sort((a, b) => b.min - a.min).map(b => b.grade + ' ' + b.min + '+').join(' · ');
TAB.sc = function () {
  if (!S.classId) return noClass();
  const bs = classBroadsheet(S.classId, S.session, S.term, S.per), lock = lockOf(S.classId), focus = focusSubject(bs.subjects), cs = canScores();
  return `<div class="card"><div class="ch"><div><div class="ct">Broadsheet</div><div class="cs">${cs ? 'Pick a subject and key in the scores.' : 'Head teacher and Education and Innovation Manager enter scores.'}</div></div></div>
   <div class="lr-bar">${classSelect('', S.classId, 'scClass')}${sessSelect(S.session, 'scSess')}${termSelect(S.term, 'scTerm')}${perSelect(S.per, 'scPer')}
    <select class="lr-in" data-c="scSubj">${cs ? '' : '<option value="">All subjects</option>'}${bs.subjects.map(s => `<option${focus === s ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select></div>
   <div class="lr-bar"><button class="btn sm" data-a="tplDown"><i class="ti ti-download"></i>Template</button>${cs ? '<label class="btn sm" style="cursor:pointer"><i class="ti ti-upload"></i>Upload scores<input type="file" accept=".xlsx,.xls,.csv" style="display:none" data-c="tplUp"></label>' : ''}
    <button class="btn sm" data-a="scPrint"><i class="ti ti-printer"></i>Print</button>${isSuper() || isAdmin() ? `<button class="btn sm" data-a="scLock">${lock ? '<i class="ti ti-lock-open"></i>Unlock' : '<i class="ti ti-lock"></i>Lock'}</button>` : ''}</div>
   ${lock ? `<div class="lr-note" style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:8px;padding:6px 10px;margin-bottom:8px;color:#1e40af">Locked by ${esc(lock.name || 'admin')} on ${nice(lock.at)}.</div>` : ''}
   ${bs.rows.length ? `<div id="lr-gsum" style="margin-bottom:8px">${gradeSummary(bs)}</div>${sheetHTML()}<div class="lr-note" style="margin-top:6px">CA1 to CA4 max ${CFG().caEach} each, Exam max ${CFG().examMax}. Blank = not taken. ${bandKey()}</div>` : empty('No active learners in this class.')}</div>`;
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
X.scPer = (p, el) => { S.per = el.value; render(); };
X.scSubj = (p, el) => { S.subjFocus = el.value; render(); };
function writeScores(classId, session, term, per, id, subject, comps) {
  const c = cls(classId), key = scId(session, term, per, id);
  const rec = scoreRec(session, term, per, id) || { id: key, session: session, term: term, per: per, learnerId: id, s: {} };
  rec.classId = classId; rec.level = c.level; rec.className = c.name; rec.by = me(); rec.at = new Date().toISOString();
  const cur = (rec.s[subject] || [null, null, null, null, null]).slice();
  comps.forEach((v, k) => { if (v !== undefined) cur[k] = v; });
  if (cur.every(x => x == null)) delete rec.s[subject]; else rec.s[subject] = cur;
  put('scores', key, rec); return rec;
}
X.score = (p, el) => {
  if (!canScores()) return bad('Score entry: Head teacher or Education Manager only');
  if (lockOf(S.classId) && !isSuper()) return bad('Scores are locked');
  const [id, i, k] = p.split('|'), subjects = subjectsFor(cls(S.classId).level), sub = subjects[+i];
  const max = +el.dataset.max, v = num(el.value);
  if (el.value !== '' && (v == null || v < 0 || v > max)) { el.classList.add('bad'); return bad('Enter 0 to ' + max); }
  el.classList.remove('bad');
  const comps = [undefined, undefined, undefined, undefined, undefined]; comps[+k] = v;
  writeScores(S.classId, S.session, S.term, S.per, id, sub, comps);
  refreshSheet();
};
function refreshSheet() {
  const bs = classBroadsheet(S.classId, S.session, S.term, S.per), focus = focusSubject(bs.subjects);
  const set = (k, html) => { const e = document.querySelector('#lr-sheet [data-cell="' + k + '"]'); if (e) e.innerHTML = html; };
  bs.rows.forEach(r => { const id = r.l.id, c = r.calc, x = focus ? c.subs[focus] : null;
    set(id + '|sub', x ? pctShow(x.raw) + '/' + x.max + ' ' + (x.band ? x.band.grade : '') : ''); set(id + '|avg', c.avg == null ? '' : String(c.avg)); set(id + '|grade', gradeBadge(c.band)); set(id + '|level', c.band ? esc(c.band.level) : ''); set(id + '|pos', r.pos ? ordinal(r.pos) : ''); });
  const g = $('lr-gsum'); if (g) g.innerHTML = gradeSummary(bs);
}
X.scLock = () => {
  const lock = lockOf(S.classId), id = subId('lock', lockKey(), S.classId);
  if (lock) { remove('subs', id); tst('Unlocked'); } else { put('subs', id, { id: id, kind: 'lock', period: lockKey(), classId: S.classId, status: 'Locked', by: me(), name: meName(), at: new Date().toISOString() }); audit('Locked scores', S.classId, lockKey()); tst('Locked', 'ti-lock'); }
  render();
};
X.scPrint = () => {
  const bs = classBroadsheet(S.classId, S.session, S.term, S.per), c = cls(S.classId), n = bs.subjects.length;
  const subW = Math.max(22, Math.min(40, Math.floor(500 / Math.max(1, n))));
  const widths = [16, 112].concat(bs.subjects.map(() => subW), [30, 24, 70, 28]);
  const heads = ['S/N', 'LEARNER'].concat(bs.subjects.map(s => '~' + abbr(s).toUpperCase()), ['~AVG', '~GRD', 'LEVEL', '~POS']);
  const rows = bs.rows.map((r, i) => [i + 1, esc(fullName(r.l))].concat(bs.subjects.map(s => { const x = r.calc.subs[s]; return x ? pctShow(x.pct) : ''; }), [r.calc.avg == null ? '' : r.calc.avg, r.calc.band ? r.calc.band.grade : '', r.calc.band ? esc(r.calc.band.level) : '', r.pos ? ordinal(r.pos) : '']));
  const avgRow = ['', '<strong>Class average</strong>'].concat(bs.subjects.map(s => { const t = bs.rows.map(r => r.calc.subs[s]).filter(Boolean).map(x => x.pct); return t.length ? '<strong>' + r1(t.reduce((a, b) => a + b, 0) / t.length) + '</strong>' : ''; }), ['', '', '', '']);
  printLandscape('BROADSHEET: ' + (c ? c.name : '').toUpperCase() + ', ' + S.session + ', TERM ' + S.term + ', ' + PERIODS[S.per].toUpperCase(), 'Scores in %. CA ' + (4 * CFG().caEach) + ' + Exam ' + CFG().examMax, ptable(widths, heads, rows.concat([avgRow]), 'bsh'), bs.subjects.map(s => abbr(s) + ' = ' + s).join('; ') + '. Grades: ' + bandKey() + '.', ['Class teacher', 'Head teacher', 'Education and Innovation Manager']);
};

/* ═════════════ score template (download) and upload ═════════════ */
function loadXLSX() {
  if (window.XLSX) return Promise.resolve(window.XLSX);
  return new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'; s.onload = () => res(window.XLSX); s.onerror = () => rej(new Error('offline')); document.head.appendChild(s); });
}
function tplData() {
  const c = cls(S.classId), subjects = subjectsFor(c.level), ros = rosterOf(S.classId);
  const head = ['Learner ID', 'Learner'], keyCols = [];
  subjects.forEach(s => COMPS.forEach(k => { head.push(s + ' | ' + k); }));
  const aoa = [
    ['S2S SCORE TEMPLATE'],
    ['Class', c.name, 'Session', S.session, 'Term', S.term, 'Period', PERIODS[S.per]],
    ['S2S|' + S.classId + '|' + S.session + '|' + S.term + '|' + S.per],
    ['Fill CA1 to CA4 (max ' + CFG().caEach + ' each) and Exam (max ' + CFG().examMax + '). Blank = not taken. Do not edit IDs or headings.'],
    [], head
  ];
  ros.forEach(l => { const rec = scoreRec(S.session, S.term, S.per, l.id), row = [l.id, fullName(l)]; subjects.forEach(s => { const v = (rec && rec.s && rec.s[s]) || []; for (let k = 0; k < 5; k++) row.push(v[k] == null ? '' : v[k]); }); aoa.push(row); });
  return { aoa: aoa, name: 'S2S-scores-' + String(c.name).replace(/[^A-Za-z0-9]+/g, '-') + '-' + S.session.replace('/', '-') + '-T' + S.term + '-' + (S.per === 'M' ? 'Mid' : 'End') };
}
X.tplDown = async () => {
  if (!S.classId) return bad('Pick a class');
  const t = tplData(); audit('Downloaded score template', S.classId, S.session + ' T' + S.term + S.per);
  try {
    const XL = await loadXLSX(), ws = XL.utils.aoa_to_sheet(t.aoa), wb = XL.utils.book_new();
    ws['!cols'] = t.aoa[5].map((h, i) => ({ wch: i === 0 ? 17 : i === 1 ? 26 : 9 }));
    XL.utils.book_append_sheet(wb, ws, 'Scores'); XL.writeFile(wb, t.name + '.xlsx'); tst('Template downloaded');
  } catch (e) { download(t.name + '.csv', t.aoa.map(r => r.map(csvq).join(',')).join('\r\n')); tst('Excel is not available offline. CSV template downloaded.', 'ti-download'); }
};
function parseCSVText(txt) { return txt.split(/\r?\n/).map(l => l.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(x => x.trim().replace(/^"|"$/g, '').replace(/""/g, '"'))); }
function parseScoreRows(rows) {
  const out = { meta: null, items: [], errors: [], cells: 0 };
  const keyRow = rows.find(r => r && r.some(c => /^S2S\|/.test(String(c || ''))));
  if (!keyRow) { out.errors.push('This is not an S2S score template.'); return out; }
  const kc = String(keyRow.find(c => /^S2S\|/.test(String(c || '')))).split('|');
  out.meta = { classId: kc[1], session: kc[2], term: +kc[3], per: kc[4] };
  const c = cls(out.meta.classId); if (!c) { out.errors.push('The class in this file does not exist here.'); return out; }
  const hi = rows.findIndex(r => r && String(r[0] || '').trim() === 'Learner ID'); if (hi < 0) { out.errors.push('Heading row not found.'); return out; }
  const subjects = subjectsFor(c.level), cols = [];
  rows[hi].forEach((h, j) => { if (j < 2) return; const p = String(h || '').split(' | '); const k = COMPS.indexOf((p[1] || '').trim()); if (p.length === 2 && k >= 0 && subjects.indexOf(p[0].trim()) >= 0) cols.push({ j: j, sub: p[0].trim(), k: k }); });
  if (!cols.length) { out.errors.push('No subject columns found.'); return out; }
  const ros = rosterOf(out.meta.classId), byId = {}; ros.forEach(l => { byId[l.id] = l; });
  rows.slice(hi + 1).forEach((r, n) => {
    const id = String(r && r[0] || '').trim(); if (!id) return;
    const l = byId[id]; if (!l) { out.errors.push('Row ' + (hi + n + 2) + ': ID ' + id + ' is not in ' + c.name); return; }
    const item = { id: id, name: fullName(l), subs: {} };
    cols.forEach(cl => {
      const raw = r[cl.j]; if (raw === '' || raw == null) return;
      const v = num(raw), max = compMax(cl.k);
      if (v == null || v < 0 || v > max) { out.errors.push(fullName(l) + ', ' + cl.sub + ' ' + COMPS[cl.k] + ': "' + raw + '" must be 0 to ' + max); return; }
      (item.subs[cl.sub] = item.subs[cl.sub] || [undefined, undefined, undefined, undefined, undefined])[cl.k] = v; out.cells++;
    });
    if (Object.keys(item.subs).length) out.items.push(item);
  });
  return out;
}
X.tplUp = async (p, el) => {
  const f = el.files && el.files[0]; el.value = ''; if (!f) return;
  if (!canScores()) return bad('Score upload: Head teacher or Education Manager only');
  let rows;
  try {
    if (/\.csv$/i.test(f.name)) rows = parseCSVText(await f.text());
    else { const XL = await loadXLSX(); const wb = XL.read(await f.arrayBuffer(), { type: 'array' }); rows = XL.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '' }); }
  } catch (e) { return bad(/\.csv$/i.test(f.name) ? 'Could not read the file' : 'Cannot read the file. Save as CSV and retry.'); }
  const r = parseScoreRows(rows); S.upl = { r: r, name: f.name };
  const c = r.meta && cls(r.meta.classId);
  modal(`<h3>Upload scores</h3>${c ? `<div style="font-size:12.5px;margin-bottom:8px"><strong>${esc(c.name)}</strong> · ${esc(r.meta.session)} · Term ${r.meta.term} · ${PERIODS[r.meta.per] || ''}</div>
   <div class="lr-kpis"><div class="lr-kpi"><b>${r.items.length}</b><span>Learners</span></div><div class="lr-kpi"><b>${r.cells}</b><span>Scores</span></div><div class="lr-kpi"><b style="color:${r.errors.length ? 'var(--rd)' : 'var(--gn)'}">${r.errors.length}</b><span>Problems</span></div></div>` : ''}
   ${r.errors.length ? `<div class="lr-note" style="color:var(--rd);max-height:160px;overflow:auto;margin-bottom:8px">${r.errors.slice(0, 20).map(esc).join('<br>')}${r.errors.length > 20 ? '<br>…' : ''}</div>` : ''}
   <div class="lr-note" style="margin-bottom:8px">Blank cells stay as they are. Cells with problems are skipped.</div>
   <div style="display:flex;gap:7px;justify-content:flex-end"><button class="btn" data-a="closeM">Cancel</button><button class="btn p" data-a="tplImport"${r.items.length ? '' : ' disabled style="opacity:.5"'}>Import ${r.items.length} learner${r.items.length === 1 ? '' : 's'}</button></div>`);
};
X.tplImport = () => {
  const u = S.upl; if (!u || !u.r.items.length) return; const m = u.r.meta;
  if (getSub('lock', m.session + '|T' + m.term + m.per, m.classId) && !isSuper()) return bad('Scores for this period are locked');
  u.r.items.forEach(it => Object.keys(it.subs).forEach(sub => writeScores(m.classId, m.session, m.term, m.per, it.id, sub, it.subs[sub])));
  audit('Uploaded scores', m.classId, u.name + ': ' + u.r.items.length + ' learners, ' + u.r.cells + ' scores');
  S.classId = m.classId; S.session = m.session; S.term = m.term; S.per = m.per; S.upl = null;
  closeModal(); tst(u.r.items.length + ' learners imported'); render();
};

/* ═════════════ comparative progress ═════════════ */
S.pg = { mode: 'class', base: 'prev', lid: '' };
function compareClass() {
  const bs = classBroadsheet(S.classId, S.session, S.term, S.per), out = [];
  bs.rows.forEach(r => {
    const cur = r.calc, bRec = baselineFor(r.l.id, S.session, S.term, S.per, S.pg.base), bc = bRec ? calcRec(bRec) : null;
    let up = 0, down = 0;
    if (bc) Object.keys(cur.subs).forEach(s => { if (bc.subs[s]) { const d = cur.subs[s].pct - bc.subs[s].pct; if (d > 1) up++; else if (d < -1) down++; } });
    out.push({ l: r.l, cur: cur, base: bc, bRec: bRec, delta: (cur.avg != null && bc && bc.avg != null) ? r1(cur.avg - bc.avg) : null, up: up, down: down });
  });
  return out;
}
const arrow = d => d == null ? '<span class="lr-note">no baseline</span>' : d > 1 ? `<span style="color:var(--gn);font-weight:700">▲ +${d}</span>` : d < -1 ? `<span style="color:var(--rd);font-weight:700">▼ ${d}</span>` : `<span style="color:var(--gr)">● ${d >= 0 ? '+' : ''}${d}</span>`;
const trendWord = d => d == null ? 'No earlier record' : d > 1 ? 'Improved' : d < -1 ? 'Declined' : 'Steady';
const recTag = r => esc(r.className || className(r.classId)) + '<div class="lr-note">' + esc(r.session) + ' ' + periodLabel(r.term, r.per) + '</div>';
function progClassHTML() {
  if (!S.classId) return noClass();
  const rows = compareClass(), both = rows.filter(r => r.delta != null);
  const nowAvg = both.length ? r1(both.reduce((a, r) => a + r.cur.avg, 0) / both.length) : null, thenAvg = both.length ? r1(both.reduce((a, r) => a + r.base.avg, 0) / both.length) : null;
  const imp = both.filter(r => r.delta > 1).length, dec = both.filter(r => r.delta < -1).length, st = both.length - imp - dec;
  const subjRows = subjectsFor(cls(S.classId).level).map(s => {
    const pairs = rows.filter(r => r.cur.subs[s] && r.base && r.base.subs[s]); if (!pairs.length) return '';
    const a = r1(pairs.reduce((x, r) => x + r.cur.subs[s].pct, 0) / pairs.length), b = r1(pairs.reduce((x, r) => x + r.base.subs[s].pct, 0) / pairs.length);
    return `<tr><td>${esc(s)}</td><td>${pairs.length}</td><td>${b}</td><td>${a}</td><td>${arrow(r1(a - b))}</td></tr>`;
  }).join('');
  return `<div class="lr-bar">${classSelect('', S.classId, 'pgClass')}${sessSelect(S.session, 'scSess')}${termSelect(S.term, 'scTerm')}${perSelect(S.per, 'scPer')}
    <select class="lr-in" data-c="pgBase"><option value="prev"${S.pg.base === 'prev' ? ' selected' : ''}>vs previous record</option><option value="lastyear"${S.pg.base === 'lastyear' ? ' selected' : ''}>vs same period last session</option></select>
    <button class="btn sm" data-a="pgPrint" style="margin-left:auto"><i class="ti ti-printer"></i>Print</button></div>
   <div class="lr-kpis"><div class="lr-kpi"><b>${thenAvg == null ? '-' : thenAvg}</b><span>Average then</span></div><div class="lr-kpi"><b>${nowAvg == null ? '-' : nowAvg}</b><span>Average now</span></div><div class="lr-kpi"><b style="color:var(--gn)">${imp}</b><span>Improved</span></div><div class="lr-kpi"><b>${st}</b><span>Steady</span></div><div class="lr-kpi"><b style="color:var(--rd)">${dec}</b><span>Declined</span></div><div class="lr-kpi"><b>${rows.length - both.length}</b><span>No earlier record</span></div></div>
   ${both.length ? `<div class="card"><div class="lr-wrap"><table class="lr-tbl"><thead><tr><th>Learner</th><th>Earlier class</th><th>Then</th><th>Now (${esc(className(S.classId))})</th><th style="min-width:130px">Change</th><th>Level now</th><th>Subjects</th><th>Trend</th></tr></thead><tbody>
   ${rows.map(r => `<tr><td>${esc(fullName(r.l))}</td><td>${r.bRec ? recTag(r.bRec) : '-'}</td><td>${r.base && r.base.avg != null ? r.base.avg + ' ' + gradeBadge(r.base.band) : '-'}</td><td>${r.cur.avg != null ? '<strong>' + r.cur.avg + '</strong> ' + gradeBadge(r.cur.band) : '-'}</td>
   <td>${arrow(r.delta)}${r.delta != null ? `<div style="display:flex;gap:2px;margin-top:3px"><div class="lr-pbar" style="flex:1"><i style="width:${r.base.avg}%;background:#94a3b8"></i></div><div class="lr-pbar" style="flex:1"><i style="width:${r.cur.avg}%"></i></div></div>` : ''}</td><td>${r.cur.band ? esc(r.cur.band.level) : '-'}</td><td>${r.base ? '<span style="color:var(--gn)">' + r.up + '▲</span> <span style="color:var(--rd)">' + r.down + '▼</span>' : '-'}</td><td>${trendWord(r.delta)}</td></tr>`).join('')}</tbody></table></div></div>
   <div class="card"><div class="ch"><div class="ct">By subject</div></div><div class="lr-wrap"><table class="lr-tbl"><thead><tr><th>Subject</th><th>Learners</th><th>Then</th><th>Now</th><th>Change</th></tr></thead><tbody>${subjRows || '<tr><td colspan="5">' + empty('No subject has scores in both periods.') + '</td></tr>'}</tbody></table></div></div>` : `<div class="card">${empty('No earlier scores to compare with.')}</div>`}`;
}
function progLearnerHTML() {
  const ls = visibleLearners().sort((a, b) => nameKey(a).localeCompare(nameKey(b)));
  if (!S.pg.lid || !learner(S.pg.lid)) S.pg.lid = (ls.find(l => l.classId === S.classId) || ls[0] || {}).id || '';
  const l = learner(S.pg.lid), recs = l ? learnerTerms(l.id) : [], calcs = recs.map(r => calcRec(r));
  const subjSet = []; recs.forEach(r => Object.keys(r.s || {}).forEach(s => { if (subjSet.indexOf(s) < 0) subjSet.push(s); }));
  return `<div class="lr-bar"><select class="lr-in" data-c="pgLearner" style="min-width:240px">${ls.map(x => `<option value="${esc(x.id)}"${x.id === S.pg.lid ? ' selected' : ''}>${esc(fullName(x))} · ${esc(className(x.classId))}</option>`).join('')}</select>${l ? '<button class="btn sm" data-a="pgPrintL" style="margin-left:auto"><i class="ti ti-printer"></i>Print</button>' : ''}</div>
  ${!l ? empty('No learners yet.') : !recs.length ? `<div class="card">${empty('No scores for ' + esc(fullName(l)) + ' yet.')}</div>` : `<div class="card"><div class="ch"><div><div class="ct">${esc(fullName(l))}</div><div class="cs">${esc(l.id)}</div></div></div>
  <div class="lr-wrap"><table class="lr-tbl"><thead><tr><th>Session</th><th>Period</th><th>Class</th><th>Average</th><th>Grade</th><th>Level</th><th style="min-width:120px">Change</th></tr></thead><tbody>
  ${recs.map((r, i) => { const c = calcs[i], d = i && c.avg != null && calcs[i - 1].avg != null ? r1(c.avg - calcs[i - 1].avg) : null; return `<tr><td>${esc(r.session)}</td><td>${periodLabel(r.term, r.per)}</td><td>${esc(r.className || className(r.classId))}</td><td><strong>${c.avg == null ? '-' : c.avg}</strong></td><td>${gradeBadge(c.band)}</td><td>${c.band ? esc(c.band.level) : '-'}</td><td>${i ? arrow(d) : '<span class="lr-note">first</span>'}${c.avg != null ? `<div class="lr-pbar" style="margin-top:3px"><i style="width:${c.avg}%"></i></div>` : ''}</td></tr>`; }).join('')}</tbody></table></div></div>
  <div class="card"><div class="ch"><div class="ct">Subjects over time (%)</div></div><div class="lr-wrap"><table class="lr-tbl"><thead><tr><th>Subject</th>${recs.map(r => `<th style="text-align:center">${esc(r.session.slice(2, 4) + '/' + r.session.slice(7))} ${periodLabel(r.term, r.per)}</th>`).join('')}</tr></thead><tbody>
  ${subjSet.map(s => `<tr><td>${esc(s)}</td>${calcs.map((c, i) => { const x = c.subs[s], pv = i ? calcs[i - 1].subs[s] : null, d = x && pv ? x.pct - pv.pct : null; return `<td style="text-align:center">${x ? pctShow(x.pct) : '-'}${d != null && Math.abs(d) > 1 ? ` <span style="font-size:10px;color:${d > 0 ? 'var(--gn)' : 'var(--rd)'}">${d > 0 ? '▲' : '▼'}${Math.abs(Math.round(d))}</span>` : ''}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div></div>`}`;
}
TAB.prog = function () {
  const m = S.pg.mode, btn = (k, t) => `<button class="btn sm${m === k ? ' p' : ''}" data-a="pgMode" data-p="${k}">${t}</button>`;
  return `<div class="card"><div class="ch"><div><div class="ct">Progress</div><div class="cs">Now against before, by class or learner.</div></div></div><div style="display:flex;gap:6px;margin-bottom:10px">${btn('class', 'By class')}${btn('learner', 'By learner')}</div>${m === 'class' ? progClassHTML() : progLearnerHTML()}</div>`;
};
X.pgMode = p => { S.pg.mode = p; render(); };
X.pgClass = (p, el) => { S.classId = el.value; render(); };
X.pgBase = (p, el) => { S.pg.base = el.value; render(); };
X.pgLearner = (p, el) => { S.pg.lid = el.value; render(); };
X.pgPrint = () => {
  const rows = compareClass(), c = cls(S.classId);
  const body = rows.map((r, i) => [i + 1, esc(fullName(r.l)), r.bRec ? esc((r.bRec.className || '') + ' ' + r.bRec.session.slice(2, 4) + '/' + r.bRec.session.slice(7) + ' ' + periodLabel(r.bRec.term, r.bRec.per)) : '-', r.base && r.base.avg != null ? r.base.avg + ' ' + r.base.band.grade : '-', r.cur.avg != null ? r.cur.avg + ' ' + r.cur.band.grade : '-', r.delta == null ? '-' : (r.delta > 0 ? '+' : '') + r.delta, r.cur.band ? esc(r.cur.band.level) : '-', trendWord(r.delta)]);
  const both = rows.filter(r => r.delta != null), now = both.length ? r1(both.reduce((a, r) => a + r.cur.avg, 0) / both.length) : '-', then = both.length ? r1(both.reduce((a, r) => a + r.base.avg, 0) / both.length) : '-';
  printPortrait('PROGRESS: ' + (c ? c.name : '').toUpperCase() + ', ' + S.session + ' T' + S.term + ' ' + PERIODS[S.per].toUpperCase(), S.pg.base === 'prev' ? 'VS PREVIOUS RECORD' : 'VS SAME PERIOD LAST SESSION',
    ptable([20, 120, 96, 44, 44, 36, 90, 66], ['S/N', 'LEARNER', 'EARLIER CLASS', '~THEN', '~NOW', '~CHANGE', 'LEVEL', 'TREND'], body),
    'Class average then ' + then + ', now ' + now + '. ' + both.filter(r => r.delta > 1).length + ' improved, ' + both.filter(r => r.delta < -1).length + ' declined. Within 1 mark is steady.', ['Class teacher', 'Head teacher']);
};
X.pgPrintL = () => {
  const l = learner(S.pg.lid); if (!l) return; const recs = learnerTerms(l.id), calcs = recs.map(r => calcRec(r));
  const rows = recs.map((r, i) => { const c = calcs[i], d = i && c.avg != null && calcs[i - 1].avg != null ? r1(c.avg - calcs[i - 1].avg) : null; return [i + 1, esc(r.session), periodLabel(r.term, r.per), esc(r.className || className(r.classId)), c.avg == null ? '-' : c.avg, c.band ? c.band.grade : '-', c.band ? esc(c.band.level) : '-', d == null ? '-' : (d > 0 ? '+' : '') + d]; });
  printPortrait('ACADEMIC PROGRESS: ' + fullName(l).toUpperCase(), l.id, ptable([20, 66, 56, 110, 44, 34, 110, 44], ['S/N', 'SESSION', 'PERIOD', 'CLASS', '~AVG', '~GRD', 'LEVEL', '~CHANGE'], rows), 'Average of all subjects, in %.', ['Class teacher', 'Head teacher']);
};
