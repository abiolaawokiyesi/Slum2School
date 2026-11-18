/* ═══════════════════════════════════════════════════════════════════════════
   Learner Records · Setup (classes, teachers, subjects, grading, calendar) and Data and privacy
   ═══════════════════════════════════════════════════════════════════════════ */
const suSub = () => S.sub.setup || 'classes';
const STAGES = { EC: ['EC'], PRI: ['P1', 'P2', 'P3', 'P4', 'P5', 'P6'], JSS: ['JSS1', 'JSS2', 'JSS3'], SSS: ['SSS1', 'SSS2', 'SSS3'] };

/* ── classes ── */
function classesHTML() {
  const all = list('classes').sort((a, b) => lvIdx(a.level) - lvIdx(b.level) || String(a.name).localeCompare(b.name));
  return `<div class="card"><div class="ch"><div><div class="ct">Classes</div><div class="cs">Every learner belongs to one class. Add one class per level, or one per level per centre.</div></div>
   <div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn sm" data-a="clsAll">Add a class for every level</button><button class="btn p sm" data-a="clsEdit" data-p=""><i class="ti ti-plus"></i>Add class</button></div></div>
   <div class="lr-wrap"><table class="lr-tbl"><thead><tr><th>Class</th><th>Level</th><th>Centre</th><th>Learners</th><th>Teachers</th><th></th></tr></thead><tbody>
   ${all.map(c => `<tr style="${c.archived ? 'opacity:.5' : ''}"><td><strong>${esc(c.name)}</strong>${c.archived ? ' <span class="bdg bn">Archived</span>' : ''}</td><td>${esc(lvName(c.level))}</td><td>${esc(c.site || '')}</td><td>${rosterOf(c.id).length}</td><td>${esc(teachersOf(c.id).join(', ') || '-')}</td><td><button class="btn sm" data-a="clsEdit" data-p="${c.id}">Edit</button></td></tr>`).join('') || `<tr><td colspan="6">${empty('No classes yet.')}</td></tr>`}</tbody></table></div></div>`;
}
X.clsEdit = id => {
  const c = id ? cls(id) : { name: '', level: 'P1', site: '' };
  modal(`<h3>${id ? 'Edit class' : 'Add a class'}</h3>${FI('c_name', 'Class name * (for example Primary 3 - Makoko)', c.name)}<div class="g2">${FS('c_level', 'Level *', LEVELS.map(l => [l.k, l.n]), c.level)}${FI('c_site', 'Centre or community', c.site)}</div>
   ${id ? `<label style="display:flex;gap:8px;font-size:12px;margin:6px 0"><input type="checkbox" id="c_arch" ${c.archived ? 'checked' : ''}> Archive this class (hide it; only possible when it has no active learners)</label>` : ''}
   <div style="display:flex;gap:7px;justify-content:flex-end"><button class="btn" data-a="closeM">Cancel</button><button class="btn p" data-a="clsSave" data-p="${id || ''}">Save</button></div>`);
};
X.clsSave = id => {
  const name = mval('c_name'), level = mval('c_level'); if (!name) return bad('Enter a class name');
  const dup = list('classes').find(c => lc(c.name) === lc(name) && c.id !== id); if (dup) return bad('A class with that name already exists');
  const c = id ? cls(id) : { id: 'C' + uid() };
  const arch = id ? mval('c_arch') : false;
  if (arch && rosterOf(c.id).length) return bad('Move the active learners out before archiving this class');
  if (id && c.level !== level && rosterOf(c.id).length && !confirm('Changing the level moves all ' + rosterOf(c.id).length + ' learners to ' + lvName(level) + '. Continue?')) return;
  Object.assign(c, { name: name, level: level, site: mval('c_site'), archived: !!arch });
  put('classes', c.id, c); if (id) rosterOf(c.id).forEach(l => { if (l.level !== level) { l.level = level; saveLearner(l); } });
  audit(id ? 'Edited class' : 'Added class', c.id, name); closeModal(); tst('Class saved'); render();
};
X.clsAll = () => {
  if (!confirm('Add one class for each of the 13 levels (Early Class, Primary 1-6, JSS 1-3, SSS 1-3) that does not exist yet?')) return;
  let n = 0; LEVELS.forEach(l => { if (!list('classes').some(c => c.level === l.k)) { const id = 'C' + uid(); put('classes', id, { id: id, name: l.n, level: l.k, site: '', archived: false }); n++; } });
  tst(n + ' classes added'); render();
};

/* ── teachers and access ── */
function teachersHTML() {
  const acc = list('access').sort((a, b) => String(a.name || a.email).localeCompare(String(b.name || b.email)));
  return `<div class="card"><div class="ch"><div><div class="ct">Teachers and who can see learner records</div><div class="cs">HR, the Executive Director and Admins always have full access. Teachers see only their own classes. Add everyone else here.</div></div><button class="btn p sm" data-a="accEdit" data-p=""><i class="ti ti-plus"></i>Add person</button></div>
   <div class="lr-wrap"><table class="lr-tbl"><thead><tr><th>Person</th><th>Role</th><th>Classes</th><th></th></tr></thead><tbody>
   ${acc.map(a => `<tr><td><strong>${esc(a.name || '')}</strong><div class="lr-note">${esc(a.email)}</div></td><td>${a.role === 'admin' ? '<span class="bdg bv">Records administrator</span>' : '<span class="bdg bb">Teacher</span>'}</td><td>${a.role === 'admin' ? '<span class="lr-note">All classes</span>' : (a.classes || []).map(id => `<span class="lr-chip">${esc(className(id))}</span>`).join('') || '<span class="lr-note">No class yet</span>'}</td><td style="white-space:nowrap"><button class="btn sm" data-a="accEdit" data-p="${esc(a.email)}">Edit</button> <button class="btn sm" data-a="accDel" data-p="${esc(a.email)}"><i class="ti ti-trash"></i></button></td></tr>`).join('') || `<tr><td colspan="4">${empty('Nobody added yet.')}</td></tr>`}</tbody></table></div></div>`;
}
function staffPeople() {
  const o = {}; try { (STAFF || []).forEach(s => { if (s.email) o[lc(s.email)] = s.n; }); } catch (e) { }
  try { Object.values(DB.getAllUsers() || {}).forEach(u => { if (u && u.email) o[lc(u.email)] = ((u.firstName || '') + ' ' + (u.lastName || '')).trim() || o[lc(u.email)]; }); } catch (e) { }
  return o;
}
X.accEdit = email => {
  const a = email ? get('access', lc(email)) : { name: '', email: '', role: 'teacher', classes: [] }, ppl = staffPeople();
  modal(`<h3>${email ? 'Edit access' : 'Add a person'}</h3><datalist id="dl_ppl">${Object.keys(ppl).map(e => `<option value="${esc(e)}">${esc(ppl[e])}</option>`).join('')}</datalist>
   <div class="fl"><label>Work email * (start typing a name or email)</label><input id="a_email" list="dl_ppl" value="${esc(a.email)}" ${email ? 'readonly' : ''} data-i="accPick"></div>${FI('a_name', 'Name', a.name)}
   ${FS('a_role', 'Role', [['teacher', 'Teacher (own classes only)'], ['admin', 'Records administrator (all classes)']], a.role)}
   <div class="fl"><label>Classes this teacher looks after</label><div style="display:flex;flex-wrap:wrap;gap:6px 14px;max-height:200px;overflow:auto;border:1px solid var(--bd);border-radius:8px;padding:8px">${classes().map(c => `<label style="font-size:12px;display:flex;gap:5px;align-items:center"><input type="checkbox" class="a_cls" value="${c.id}" ${(a.classes || []).indexOf(c.id) >= 0 ? 'checked' : ''}>${esc(c.name)}</label>`).join('') || '<span class="lr-note">Add classes first.</span>'}</div></div>
   <div style="display:flex;gap:7px;justify-content:flex-end"><button class="btn" data-a="closeM">Cancel</button><button class="btn p" data-a="accSave" data-p="${esc(email || '')}">Save</button></div>`);
};
X.accPick = (p, el) => { const ppl = staffPeople(), n = ppl[lc(el.value)]; const nm = modalEl.querySelector('#a_name'); if (n && nm && !nm.value) nm.value = n; };
X.accSave = () => {
  const email = lc(mval('a_email')); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return bad('Enter a valid email');
  const cl = [...modalEl.querySelectorAll('.a_cls:checked')].map(x => x.value), role = mval('a_role');
  if (role === 'teacher' && !cl.length) return bad('Choose at least one class, or make this person a records administrator');
  put('access', email, { id: email, email: email, name: mval('a_name') || staffPeople()[email] || email, role: role, classes: role === 'admin' ? [] : cl });
  audit('Changed learner-record access', email, role + ' ' + cl.length + ' classes'); closeModal(); tst('Saved'); render();
};
X.accDel = email => { if (!confirm('Remove learner-record access for ' + email + '?')) return; remove('access', lc(email)); audit('Removed learner-record access', email, ''); tst('Removed', 'ti-trash'); render(); };

/* ── subjects ── */
S.suLv = S.suLv || 'P1';
function subjectsHTML() {
  const cfg = CFG(), cur = subjectsFor(S.suLv), custom = !!(cfg.subjects[S.suLv] && cfg.subjects[S.suLv].length);
  return `<div class="card"><div class="ch"><div><div class="ct">Subjects and marks</div><div class="cs">The subjects teachers key in on the broadsheet, per level. One subject per line.</div></div></div>
   <div class="lr-bar"><select class="lr-in" data-c="suLv">${LEVELS.map(l => `<option value="${l.k}"${S.suLv === l.k ? ' selected' : ''}>${l.n}</option>`).join('')}</select><span class="lr-note">${custom ? 'Customised' : 'Standard list'}</span></div>
   <textarea id="su_txt" rows="10" style="width:100%;border:1.5px solid var(--bd);border-radius:8px;padding:8px;font-size:12.5px;font-family:var(--fn)">${esc(cur.join('\n'))}</textarea>
   <label style="display:flex;gap:8px;font-size:12px;margin:8px 0;align-items:center"><input type="checkbox" id="su_all"> Use this list for every level in the same stage (${Object.keys(STAGES).map(k => STAGES[k].indexOf(S.suLv) >= 0 ? STAGES[k].map(lvName).join(', ') : '').join('')})</label>
   <div style="display:flex;gap:7px;justify-content:flex-end;margin-bottom:12px"><button class="btn" data-a="suReset">Back to the standard list</button><button class="btn p" data-a="suSave">Save subjects</button></div>
   <div class="g3"><div class="fl"><label>Continuous assessment (CA) maximum</label><input id="su_ca" type="number" value="${cfg.caMax}"></div><div class="fl"><label>Exam maximum</label><input id="su_ex" type="number" value="${cfg.examMax}"></div><div class="fl"><label>Pass mark</label><input id="su_pm" type="number" value="${cfg.passMark}"></div></div>
   <div class="lr-note">CA and exam should add up to 100. Changing the maximum does not change scores already keyed in.</div>
   <div style="text-align:right;margin-top:8px"><button class="btn p" data-a="suMarks">Save marks</button></div></div>`;
}
const inpv = id => { const e = $(id); return e ? e.value : ''; };
X.suLv = (p, el) => { S.suLv = el.value; render(); };
X.suSave = () => {
  const lines = inpv('su_txt').split(/\r?\n/).map(s => s.trim()).filter(Boolean); if (!lines.length) return bad('Enter at least one subject');
  const subj = Object.assign({}, CFG().subjects), targets = ($('su_all') && $('su_all').checked) ? (Object.keys(STAGES).map(k => STAGES[k]).find(g => g.indexOf(S.suLv) >= 0) || [S.suLv]) : [S.suLv];
  targets.forEach(k => { subj[k] = lines; }); saveCfg({ subjects: subj }); audit('Changed subjects', S.suLv, lines.length + ' subjects'); tst('Subjects saved'); render();
};
X.suReset = () => { const subj = Object.assign({}, CFG().subjects); delete subj[S.suLv]; saveCfg({ subjects: subj }); tst('Standard list restored'); render(); };
X.suMarks = () => {
  const ca = num(inpv('su_ca')), ex = num(inpv('su_ex')), pm = num(inpv('su_pm'));
  if (ca == null || ex == null || ca < 0 || ex < 0 || ca + ex <= 0) return bad('Enter valid maximum marks'); if (pm == null || pm < 0 || pm > 100) return bad('Pass mark must be from 0 to 100');
  if (ca + ex !== 100 && !confirm('CA and exam add up to ' + (ca + ex) + ', not 100. Averages will be out of ' + (ca + ex) + '. Continue?')) return;
  saveCfg({ caMax: ca, examMax: ex, passMark: pm }); audit('Changed marking scheme', '', ca + '+' + ex + ', pass ' + pm); tst('Saved'); render();
};

/* ── grading ── */
function gradingHTML() {
  const b = CFG().bands.slice().sort((a, c) => c.min - a.min);
  return `<div class="card"><div class="ch"><div><div class="ct">Grading system and academic levels</div><div class="cs">A learner's score band gives a grade for each subject. The average over all subjects gives the overall grade and academic level shown on the broadsheet.</div></div></div>
   <div class="lr-wrap"><table class="lr-tbl" id="bands"><thead><tr><th>From (score)</th><th>Grade</th><th>Remark</th><th>Academic level</th><th></th></tr></thead><tbody>
   ${b.map(x => `<tr><td><input class="lr-in g_min" type="number" min="0" max="100" value="${x.min}" style="width:70px"></td><td><input class="lr-in g_gr" value="${esc(x.grade)}" style="width:60px"></td><td><input class="lr-in g_rm" value="${esc(x.remark)}"></td><td><input class="lr-in g_lv" value="${esc(x.level)}"></td><td><button class="btn sm" data-a="gDel"><i class="ti ti-trash"></i></button></td></tr>`).join('')}</tbody></table></div>
   <div style="display:flex;gap:7px;justify-content:space-between;margin-top:10px;flex-wrap:wrap"><button class="btn sm" data-a="gAdd">Add a band</button><div style="display:flex;gap:7px"><button class="btn" data-a="gReset">Back to standard</button><button class="btn p" data-a="gSave">Save grading</button></div></div></div>`;
}
X.gAdd = () => { const t = $('bands').querySelector('tbody'), tr = document.createElement('tr'); tr.innerHTML = '<td><input class="lr-in g_min" type="number" value="0" style="width:70px"></td><td><input class="lr-in g_gr" style="width:60px"></td><td><input class="lr-in g_rm"></td><td><input class="lr-in g_lv"></td><td><button class="btn sm" data-a="gDel"><i class="ti ti-trash"></i></button></td>'; t.appendChild(tr); };
X.gDel = (p, el) => { const tr = el.closest('tr'); if (tr) tr.remove(); };
X.gSave = () => {
  const rows = [...document.querySelectorAll('#bands tbody tr')].map(tr => ({ min: num(tr.querySelector('.g_min').value), grade: tr.querySelector('.g_gr').value.trim(), remark: tr.querySelector('.g_rm').value.trim(), level: tr.querySelector('.g_lv').value.trim() }));
  if (rows.length < 2) return bad('Keep at least two bands'); if (rows.some(r => r.min == null || !r.grade || !r.level)) return bad('Every band needs a starting score, a grade and a level');
  if (!rows.some(r => r.min === 0)) return bad('One band must start at 0 so every score has a grade');
  if (new Set(rows.map(r => r.min)).size !== rows.length) return bad('Two bands start at the same score');
  saveCfg({ bands: rows }); audit('Changed grading bands', '', rows.length + ' bands'); tst('Grading saved'); render();
};
X.gReset = () => { saveCfg({ bands: DEF_BANDS }); tst('Standard grading restored'); render(); };

/* ── calendar and tracing settings ── */
function calendarHTML() {
  const c = CFG().calendar;
  return `<div class="card"><div class="ch"><div><div class="ct">School calendar</div><div class="cs">Term dates decide which days need a register, and when termly tasks are due.</div></div></div>
   <div class="g2" style="max-width:520px">${FI('k_sess', 'Session (for example 2026/2027)', c.session)}<div></div></div>
   ${c.terms.map(t => `<div class="g3" style="max-width:620px"><div class="fl"><label>&nbsp;</label><div style="padding:8px 0;font-weight:600">Term ${t.n}</div></div>${FI('k_s' + t.n, 'Starts', t.start, 'type="date"')}${FI('k_e' + t.n, 'Ends', t.end, 'type="date"')}</div>`).join('')}
   <div class="fl"><label>Holidays and closed days (one date per line, YYYY-MM-DD)</label><textarea id="k_hol" rows="4" style="width:100%;border:1.5px solid var(--bd);border-radius:8px;padding:8px;font-size:12px">${esc((c.holidays || []).join('\n'))}</textarea></div>
   <div style="display:flex;gap:7px;justify-content:space-between;margin-top:8px;flex-wrap:wrap"><button class="btn" data-a="kNext">Start the next session (move dates on one year)</button><button class="btn p" data-a="kSave">Save calendar</button></div></div>
   <div class="card"><div class="ch"><div><div class="ct">Tracing</div><div class="cs">A tracing case opens when a learner misses this many school days in a row without a reason.</div></div></div>
   <div class="lr-bar"><input id="k_trace" type="number" min="2" max="15" value="${CFG().traceDays}" style="width:80px" class="lr-in"> <span class="lr-note">school days (the standard is 5)</span><button class="btn p sm" data-a="kTrace">Save</button></div>
   <div class="lr-note">The protocol steps (call, second call, home visit, community enquiries, escalation, decision at day 30) are the same for every case. They are listed on the Data and privacy page.</div></div>`;
}
X.kSave = () => {
  const terms = [1, 2, 3].map(n => ({ n: n, start: inpv('k_s' + n), end: inpv('k_e' + n) }));
  if (terms.some(t => !t.start || !t.end || t.end < t.start)) return bad('Check the term dates: each needs a start and an end after it');
  if (terms[1].start <= terms[0].end || terms[2].start <= terms[1].end) return bad('Terms must follow one another without overlapping');
  const hol = inpv('k_hol').split(/[\s,]+/).filter(x => /^\d{4}-\d{2}-\d{2}$/.test(x));
  saveCfg({ calendar: { session: inpv('k_sess').trim() || CFG().calendar.session, terms: terms, holidays: hol } }); S.session = ''; audit('Changed calendar', '', inpv('k_sess')); tst('Calendar saved'); render();
};
X.kNext = () => {
  const c = CFG().calendar, a = c.session.split('/'); if (!confirm('Start ' + (+a[0] + 1) + '/' + (+a[1] + 1) + '? Term dates move on by one year. Do the year-end promotion (Learners tab) first.')) return;
  const sh = d => (+d.slice(0, 4) + 1) + d.slice(4);
  saveCfg({ calendar: { session: (+a[0] + 1) + '/' + (+a[1] + 1), terms: c.terms.map(t => ({ n: t.n, start: sh(t.start), end: sh(t.end) })), holidays: [] } }); S.session = ''; audit('Started new session', '', ''); tst('New session started'); render();
};
X.kTrace = () => { const n = num(inpv('k_trace')); if (n == null || n < 2 || n > 15) return bad('Use 2 to 15 school days'); saveCfg({ traceDays: n }); tst('Saved'); render(); };

TAB.setup = function () {
  const sub = suSub(), btn = (k, t) => `<button class="btn sm${sub === k ? ' p' : ''}" data-a="suSub" data-p="${k}">${t}</button>`;
  return `<div style="display:flex;gap:6px;margin-bottom:10px;flex-wrap:wrap">${btn('classes', 'Classes')}${btn('teachers', 'Teachers and access')}${btn('subjects', 'Subjects and marks')}${btn('grading', 'Grading')}${btn('calendar', 'Calendar and tracing')}</div>` +
    (sub === 'teachers' ? teachersHTML() : sub === 'subjects' ? subjectsHTML() : sub === 'grading' ? gradingHTML() : sub === 'calendar' ? calendarHTML() : classesHTML());
};
X.suSub = p => { S.sub.setup = p; render(); };

/* ═════════════ data and privacy ═════════════ */
const PROC_VERSION = '1.0';
const PROCEDURES = [
  ['1. Purpose', 'These procedures say how Slum2School Africa collects, uses, protects and removes learner information in the Learner Records system. They apply to everyone who can see learner records: HR, the Executive Director, records administrators and teachers.'],
  ['2. What we keep, and why', 'We keep only what is needed to teach, support and look after each learner: who they are, where they are, who is responsible for them, how they are doing at school, and where they went when they left. Every field is listed, with its meaning, in the data dictionary. If a field is not in the dictionary it is not collected. We do not keep scans of birth certificates, photographs or medical reports in the system.'],
  ['3. Consent', 'A learner\'s record cannot be created until the parent or guardian has agreed, and has been told who can see the information and why it is kept. Photo, film and story consent is recorded separately and defaults to No. Where a child can understand, we also ask for their agreement. Consent can be withdrawn; see section 9.'],
  ['4. Who can see what', 'Every learner has one record with one unique Learner ID. Teachers see only the learners in their own classes. Records administrators (HR, the Executive Director and people HR names) see all learners. Nobody else can open learner records. Phone numbers are partly hidden in lists and shown in full only when a record is opened. Opening a record is logged.'],
  ['5. Accuracy', 'Details are checked every month (learner verification), every term (roll call) and every year (household update). If someone tells us a detail is wrong it is corrected within five working days. A record is never overwritten without a trace: class changes, status changes and exits are kept in the learner\'s history.'],
  ['6. Keeping it safe', 'Use only your own sign-in and sign out when you leave a shared device. Lock your phone or laptop with a PIN or password. Do not photograph the screen, and do not send lists of learners by WhatsApp or email. Printed lists are kept locked and shredded when no longer needed. Exports are downloaded only by a records administrator, are logged, and are deleted after use. Use the anonymised export for reports.'],
  ['7. Sharing outside Slum2School', 'Learner information is shared with a donor, school, government body or partner only with the written approval of the Executive Director, and in anonymised form unless the law or a safeguarding duty requires names. Safeguarding concerns are reported to the Safeguarding Lead on the same day, whatever the consent position.'],
  ['8. Keeping and deleting records', 'A record is kept while the learner is enrolled and for the follow-up period after they leave (the 6 and 12 month calls). The retention period after that is set in writing by the Data Protection Officer. Until it is set, no record is deleted. A record entered twice by mistake is removed by a records administrator and the removal is logged.'],
  ['9. The family\'s rights', 'A parent or guardian may ask to see their child\'s record, to correct it, or to ask for it to be removed. The records administrator answers within 30 days. Removing a record needs the approval of the Executive Director. Safeguarding and legal duties may mean some information must be kept.'],
  ['10. If something goes wrong', 'Anyone who loses a device with learner information, sees records they should not, or sends information to the wrong person tells HR and the Data Protection Officer at once, and within 24 hours. The Nigeria Data Protection Act 2023 requires serious breaches to be reported to the Commission within 72 hours; the Data Protection Officer decides and makes that report.'],
  ['11. Checking that we follow this', 'The audit log records who viewed a record, who changed one, and every export and print. HR reviews it each term. Anyone given access completes the data protection and safeguarding session first.']
];
S.dpSub = S.dpSub || 'dict';
function dictHTML() {
  const rows = DICT.concat(OTHER_DICT);
  return `<div class="card"><div class="ch"><div><div class="ct">Data dictionary</div><div class="cs">The single list of every item of information held, what it means, and the values allowed. Forms and imports follow it. Fields marked sensitive get extra care.</div></div><div style="display:flex;gap:6px"><button class="btn sm" data-a="dictCsv"><i class="ti ti-download"></i>Download</button><button class="btn sm" data-a="dictPrint"><i class="ti ti-printer"></i>Print</button></div></div>
   <div class="lr-wrap"><table class="lr-tbl"><thead><tr><th>Item</th><th>Meaning</th><th>Type</th><th>Needed</th><th>Allowed values</th><th>Sensitive</th></tr></thead><tbody>${rows.map(r => `<tr><td><strong>${esc(r.l)}</strong></td><td style="min-width:260px">${esc(r.def)}</td><td>${esc(r.t)}</td><td>${esc(r.req)}</td><td>${esc(r.v)}</td><td>${r.s ? '<span class="bdg ba">Yes</span>' : ''}</td></tr>`).join('')}</tbody></table></div>
   <h3 style="margin:16px 0 6px;font-size:14px;color:var(--nv)">The 30-day tracing protocol</h3>
   <div class="lr-wrap"><table class="lr-tbl"><thead><tr><th>By day</th><th>Step</th><th>What to do</th></tr></thead><tbody>${TRACE_STEPS.map(s => `<tr><td>${s.day}</td><td><strong>${esc(s.t)}</strong></td><td>${esc(s.d)}</td></tr>`).join('')}</tbody></table></div></div>`;
}
X.dictCsv = () => { download('S2S-learner-data-dictionary.csv', [['Item', 'Meaning', 'Type', 'Needed', 'Allowed values', 'Sensitive']].concat(DICT.concat(OTHER_DICT).map(r => [r.l, r.def, r.t, r.req, r.v, r.s ? 'Yes' : ''])).map(r => r.map(csvq).join(',')).join('\r\n')); audit('Downloaded data dictionary', '', ''); };
X.dictPrint = () => printPortrait('LEARNER DATA DICTIONARY', '', ptable([100, 280, 56, 40, 76], ['ITEM', 'MEANING', 'TYPE', 'NEEDED', 'SENSITIVE'], DICT.concat(OTHER_DICT).map(r => [esc(r.l), esc(r.def), esc(r.t), esc(r.req), r.s ? 'Yes' : ''])), 'Version ' + PROC_VERSION + '. Items marked sensitive are shown only to people who need them.');
function procHTML() {
  const cfg = CFG(), ap = cfg.procApproved && cfg.procApproved.version === PROC_VERSION ? cfg.procApproved : null;
  const exec = (typeof isExec === 'function' && isExec(CU)) || (CU && CU.type === 'superadmin');
  return `<div class="card"><div class="ch"><div><div class="ct">Data-handling procedures</div><div class="cs">Version ${PROC_VERSION}. Everyone with access reads these before they start.</div></div><button class="btn sm" data-a="procPrint"><i class="ti ti-printer"></i>Print</button></div>
   <div style="border:1px solid ${ap ? '#86efac' : '#fde68a'};background:${ap ? '#f0fdf4' : '#fffbeb'};border-radius:10px;padding:10px 12px;margin-bottom:12px;font-size:12.5px">${ap ? '<strong style="color:#166534">Approved</strong> by ' + esc(ap.by) + ' on ' + nice(ap.date) + '.' : '<strong style="color:#92400e">Waiting for approval.</strong> These procedures are a working draft until the Executive Director approves them.'}
    ${!ap && exec ? ' <button class="btn p sm" data-a="procApprove" style="margin-left:8px">Approve version ' + PROC_VERSION + '</button>' : ''}</div>
   ${PROCEDURES.map(p => `<h3 style="margin:12px 0 3px;font-size:13.5px;color:var(--nv)">${esc(p[0])}</h3><div style="font-size:12.5px;line-height:1.6">${esc(p[1])}</div>`).join('')}
   <h3 style="margin:14px 0 3px;font-size:13.5px;color:var(--nv)">People to contact</h3>
   <div class="g2" style="max-width:620px">${isAdmin() ? `<div class="fl"><label>Data Protection Officer (name and contact)</label><input id="p_dpo" class="lr-in" style="width:100%" value="${esc(cfg.dpo || '')}"></div><div class="fl"><label>Retention after the follow-up period</label><input id="p_ret" class="lr-in" style="width:100%" value="${esc(cfg.retention || '')}" placeholder="Not yet set by the DPO"></div><div><button class="btn sm p" data-a="procSave">Save</button></div>` : `<div class="lr-note">Data Protection Officer: ${esc(cfg.dpo || 'not yet named')}<br>Retention: ${esc(cfg.retention || 'not yet set; nothing is deleted')}</div>`}</div></div>`;
}
X.procSave = () => { saveCfg({ dpo: inpv('p_dpo'), retention: inpv('p_ret') }); audit('Updated DPO and retention', '', ''); tst('Saved'); render(); };
X.procApprove = () => { if (!confirm('Approve version ' + PROC_VERSION + ' of the data-handling procedures?')) return; saveCfg({ procApproved: { version: PROC_VERSION, by: meName(), email: me(), date: today() } }); audit('Approved data-handling procedures', '', 'v' + PROC_VERSION); tst('Approved'); render(); };
X.procPrint = () => printPortrait('LEARNER DATA-HANDLING PROCEDURES', 'VERSION ' + PROC_VERSION, PROCEDURES.map((p, i) => `<div style="margin:${i ? 7 : 6}pt 0 0 24.8pt;width:551pt;font:400 8.6pt/11.4pt Arial,Helvetica,sans-serif;color:#000"><div style="font-weight:700">${esc(p[0])}</div><div>${esc(p[1])}</div></div>`).join(''), (CFG().procApproved && CFG().procApproved.version === PROC_VERSION) ? 'Approved by ' + CFG().procApproved.by + ' on ' + nice(CFG().procApproved.date) + '.' : 'Draft: not yet approved by the Executive Director.', ['Executive Director']);

S.auF = S.auF || '';
function auditHTML() {
  if (!isAdmin()) return `<div class="card">${empty('Only records administrators can read the audit log.')}</div>`;
  const q = lc(S.auF); let rows = list('audit').sort((a, b) => a.t < b.t ? 1 : -1);
  if (q) rows = rows.filter(r => lc(r.action + ' ' + r.name + ' ' + r.by + ' ' + r.target + ' ' + r.detail).indexOf(q) >= 0);
  return `<div class="card"><div class="ch"><div><div class="ct">Audit log</div><div class="cs">Every view of a record, edit, export and print. ${list('audit').length} entries.</div></div><button class="btn sm" data-a="auCsv"><i class="ti ti-download"></i>Download</button></div>
   <div class="lr-bar"><input data-i="auSearch" placeholder="Filter by person, action or learner ID…" value="${esc(S.auF)}" style="min-width:240px"></div>
   <div id="au-list" class="lr-wrap" style="max-height:60vh">${auRows(rows)}</div></div>`;
}
const auRows = rows => `<table class="lr-tbl"><thead><tr><th>When</th><th>Who</th><th>Action</th><th>Record</th><th>Detail</th></tr></thead><tbody>${rows.slice(0, 300).map(r => `<tr><td style="white-space:nowrap">${nice(r.t)} ${esc(r.t.slice(11, 16))}</td><td>${esc(r.name || r.by)}</td><td>${esc(r.action)}</td><td style="font-family:monospace;font-size:10.5px">${esc(r.target)}</td><td>${esc(r.detail)}</td></tr>`).join('') || '<tr><td colspan="5">' + empty('Nothing logged.') + '</td></tr>'}</tbody></table>`;
X.auSearch = (p, el) => { S.auF = el.value; const q = lc(S.auF); let rows = list('audit').sort((a, b) => a.t < b.t ? 1 : -1); if (q) rows = rows.filter(r => lc(r.action + ' ' + r.name + ' ' + r.by + ' ' + r.target + ' ' + r.detail).indexOf(q) >= 0); $('au-list').innerHTML = auRows(rows); };
X.auCsv = () => { download('S2S-learner-audit-' + today() + '.csv', [['When', 'Who', 'Action', 'Record', 'Detail']].concat(list('audit').sort((a, b) => a.t < b.t ? 1 : -1).map(r => [r.t, r.name || r.by, r.action, r.target, r.detail])).map(r => r.map(csvq).join(',')).join('\r\n')); audit('Downloaded audit log', '', ''); };

function storageHTML() {
  const s = LR.syncState(), counts = COLS.map(c => [c, list(c).length]);
  return `<div class="card"><div class="ch"><div><div class="ct">Storage and backup</div><div class="cs">Records are kept on this device first and uploaded to the S2S cloud when you are online.</div></div></div>
  <div style="font-size:12.5px;margin-bottom:8px">${syncHTML()}</div><div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">${counts.filter(c => c[1]).map(c => `<span class="lr-chip">${c[0]}: <strong>${c[1]}</strong></span>`).join('') || '<span class="lr-note">Nothing stored yet.</span>'}</div>
  <div class="lr-note" style="margin-bottom:8px">First time using the cloud? Ask HR to run <strong>supabase/13_v614_learner_records.sql</strong> once in the Supabase SQL Editor. Until then everything still works on each device.</div>
  ${isAdmin() ? '<button class="btn sm" data-a="backup"><i class="ti ti-database-export"></i>Download a full backup (contains personal data)</button>' : ''}</div>`;
}
X.backup = () => {
  if (!isAdmin()) return; const out = {}; COLS.forEach(c => { out[c] = list(c); });
  const blob = new Blob([JSON.stringify(out)], { type: 'application/json' }), a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'S2S-learner-backup-' + today() + '.json'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 600);
  audit('Downloaded full backup', '', ''); tst('Backup downloaded. Keep it secure.', 'ti-database-export');
};
TAB.data = function () {
  const sub = S.dpSub, btn = (k, t) => `<button class="btn sm${sub === k ? ' p' : ''}" data-a="dpSub" data-p="${k}">${t}</button>`;
  return `<div style="display:flex;gap:6px;margin-bottom:10px;flex-wrap:wrap">${btn('dict', 'Data dictionary')}${btn('proc', 'Data-handling procedures')}${isAdmin() ? btn('audit', 'Audit log') : ''}${btn('store', 'Storage and backup')}</div>` +
    (sub === 'proc' ? procHTML() : sub === 'audit' ? auditHTML() : sub === 'store' ? storageHTML() : dictHTML());
};
X.dpSub = p => { S.dpSub = p; render(); };
