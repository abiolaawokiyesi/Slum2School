/* ═══════════════════════════════════════════════════════════════════════════
   Learner Records · data dictionary, register, profile, enrol, exit, import, year-end promotion
   ═══════════════════════════════════════════════════════════════════════════ */
/* the one data dictionary: forms, import and the Data and privacy page all follow it */
const DICT = [
  { k: 'id', l: 'Learner ID', def: 'Unique identifier created once at enrolment (S2S-YY-XXXXXC). The last character is a check character so a mistyped ID is caught. It never changes, is never reused and holds no personal information.', t: 'Text', req: 'System', v: 'S2S-26-K7M3QXA', s: 0 },
  { k: 'first', l: 'First name', def: 'Learner\'s first (given) name as on the birth certificate or school record.', t: 'Text', req: 'Yes', v: '', s: 0 },
  { k: 'middle', l: 'Middle name', def: 'Other given names, if any.', t: 'Text', req: 'No', v: '', s: 0 },
  { k: 'last', l: 'Surname', def: 'Family name.', t: 'Text', req: 'Yes', v: '', s: 0 },
  { k: 'sex', l: 'Sex', def: 'Sex recorded for reporting and safeguarding.', t: 'List', req: 'Yes', v: 'Female, Male', s: 0 },
  { k: 'dob', l: 'Date of birth', def: 'Date of birth. Used to work out age and check the learner is in an age-appropriate class.', t: 'Date (YYYY-MM-DD)', req: 'Yes', v: 'Not in the future; age 2 to 25', s: 1 },
  { k: 'dobEst', l: 'Date of birth is an estimate', def: 'Ticked when no birth record exists and the date was estimated.', t: 'Yes/No', req: 'No', v: 'Yes, No', s: 0 },
  { k: 'birthCert', l: 'Birth certificate', def: 'Whether the learner has a birth certificate. Only the status is kept, never a scan or number.', t: 'List', req: 'No', v: 'Yes, No, In process', s: 1 },
  { k: 'enrolDate', l: 'Enrolment date', def: 'Date the learner first joined a Slum2School class.', t: 'Date', req: 'Yes', v: '', s: 0 },
  { k: 'entryLevel', l: 'Entry class', def: 'Class level when first enrolled. Never edited after enrolment.', t: 'List', req: 'System', v: 'Early Class, Primary 1-6, JSS 1-3, SSS 1-3', s: 0 },
  { k: 'classId', l: 'Current class', def: 'The class the learner is in now. Changes at promotion, repeat or transfer between classes. Every change is kept in the history.', t: 'List', req: 'Yes', v: 'Classes set up by HR', s: 0 },
  { k: 'status', l: 'Status', def: 'Where the learner is in the life cycle.', t: 'List', req: 'System', v: 'Active, Graduated, Transferred out, Withdrawn, Deceased, Unaccounted For', s: 0 },
  { k: 'statusDate', l: 'Status date', def: 'Date the status last changed.', t: 'Date', req: 'System', v: '', s: 0 },
  { k: 'site', l: 'Community / learning centre', def: 'Community or centre where the learner attends (for example Makoko, Epe).', t: 'Text', req: 'No', v: '', s: 0 },
  { k: 'guardian', l: 'Parent or guardian', def: 'Name of the adult responsible for the learner.', t: 'Text', req: 'Yes', v: '', s: 1 },
  { k: 'guardianRel', l: 'Relationship', def: 'Guardian\'s relationship to the learner (mother, father, aunt, grandparent, other).', t: 'Text', req: 'No', v: '', s: 1 },
  { k: 'phone', l: 'Guardian phone', def: 'Main phone number used for attendance follow-up and tracing.', t: 'Phone', req: 'Yes', v: '', s: 1 },
  { k: 'phone2', l: 'Alternative contact', def: 'Second number (relative, neighbour or community leader) used when the guardian cannot be reached.', t: 'Phone', req: 'No', v: '', s: 1 },
  { k: 'address', l: 'Home address', def: 'Where the household lives, detailed enough for a home visit.', t: 'Text', req: 'Yes', v: '', s: 1 },
  { k: 'lga', l: 'LGA / area', def: 'Local government area or neighbourhood.', t: 'Text', req: 'No', v: '', s: 0 },
  { k: 'household', l: 'People in the household', def: 'Number of people living in the household. Updated each year.', t: 'Number', req: 'No', v: '1 to 30', s: 1 },
  { k: 'orphan', l: 'Orphan status', def: 'Whether the learner has lost one or both parents. Used to target support.', t: 'List', req: 'No', v: 'None, One parent, Both parents, Not known', s: 1 },
  { k: 'support', l: 'Learning or health support need', def: 'Short note on any disability, health condition or learning need the teacher must know. Sensitive: keep it brief and factual.', t: 'Text', req: 'No', v: '', s: 1 },
  { k: 'consent', l: 'Guardian consent recorded', def: 'The parent or guardian agreed to the learner\'s data being kept by Slum2School for education and safeguarding. A record cannot be saved without it.', t: 'Yes/No', req: 'Yes', v: 'Yes', s: 0 },
  { k: 'consentDate', l: 'Consent date', def: 'Date the guardian gave consent.', t: 'Date', req: 'Yes', v: '', s: 0 },
  { k: 'photoConsent', l: 'Photo and story consent', def: 'Whether the guardian (and the learner) agreed to photos, film or stories. Default No.', t: 'Yes/No', req: 'No', v: 'Yes, No', s: 0 },
  { k: 'exitDate', l: 'Exit date', def: 'Date the learner left the programme.', t: 'Date', req: 'On exit', v: '', s: 0 },
  { k: 'exitType', l: 'Exit type', def: 'How the learner left.', t: 'List', req: 'On exit', v: 'Graduated, Transferred out, Withdrawn, Deceased', s: 0 },
  { k: 'exitReason', l: 'Reason for leaving', def: 'Short reason (relocation, school fees, work, completed SSS 3, other).', t: 'Text', req: 'On exit', v: '', s: 0 },
  { k: 'destination', l: 'Where they went', def: 'Next school, training or work, if known. Updated at the 6 and 12 month follow-ups.', t: 'Text', req: 'No', v: '', s: 0 },
  { k: 'history', l: 'History', def: 'Automatic log of every enrolment, class change, status change and exit, with date and who recorded it.', t: 'Log', req: 'System', v: '', s: 0 },
  { k: 'createdAt', l: 'Created at / by', def: 'When the record was created and by whom.', t: 'Date-time', req: 'System', v: '', s: 0 },
  { k: 'updatedAt', l: 'Last updated at / by', def: 'When the record last changed and by whom.', t: 'Date-time', req: 'System', v: '', s: 0 }
];
const OTHER_DICT = [
  { k: 'Attendance', l: 'Daily attendance', def: 'One register per class per school day. Each learner is Present (P), Late (L), Absent (A) or Excused (E, a reason is known). Late counts as present.', t: 'Per class per day', req: 'Daily', v: 'P, L, A, E', s: 0 },
  { k: 'Scores', l: 'Subject scores', def: 'Per learner, per subject, per term: continuous assessment (default out of 40) plus exam (default out of 60) = total out of 100. A blank means the subject was not taken.', t: 'Number', req: 'Each term', v: '0 to the maximum', s: 0 },
  { k: 'Grade and level', l: 'Grade and academic level', def: 'Worked out from the total score using the grading bands set by HR (default A 75+, B 65, C 55, D 45, E 40, F below 40) and an academic level name for the overall average.', t: 'Calculated', req: 'System', v: '', s: 0 },
  { k: 'Weekly return', l: 'Weekly attendance return', def: 'Each class teacher submits the week\'s attendance summary; the records administrator accepts it or returns it for correction.', t: 'Per class per week', req: 'Weekly', v: 'Submitted, Accepted, Returned', s: 0 },
  { k: 'Monthly verification', l: 'Monthly learner verification', def: 'Each month the class teacher confirms every learner is still enrolled and attending.', t: 'Per learner per month', req: 'Monthly', v: 'Verified attending, Not attending, Cannot confirm', s: 0 },
  { k: 'Roll call', l: 'Termly roll call', def: 'Once a term every learner is physically or virtually seen and recorded.', t: 'Per learner per term', req: 'Termly', v: 'Seen, Not seen', s: 0 },
  { k: 'Household update', l: 'Annual household update', def: 'Each year the guardian and contact details, address and household facts are confirmed with the family.', t: 'Per learner per session', req: 'Yearly', v: '', s: 1 },
  { k: 'Leaver follow-up', l: 'Leaver follow-up', def: 'Six and twelve months after a learner leaves, the school contacts them or the family to record what they are doing now.', t: 'Per leaver, twice', req: '6 and 12 months', v: 'In school, Training or apprenticeship, Working, Not in school or work, Relocated, Unreachable, Deceased', s: 0 },
  { k: 'Tracing case', l: 'Tracing case', def: 'Opened when a learner misses the set number of school days in a row (default 5) without a reason. Follows the 30-day tracing protocol and ends as Located or Unaccounted For.', t: 'Per learner', req: 'When triggered', v: 'Open, Located, Unaccounted', s: 0 }
];

const lvFromClass = id => { const c = cls(id); return c ? c.level : ''; };
const statusBadge = s => s === 'Active' ? '<span class="bdg bg">Active</span>' : s === 'Unaccounted For' ? '<span class="bdg br">Unaccounted</span>' : s === 'Graduated' ? '<span class="bdg bv">Graduated</span>' : '<span class="bdg bn">' + esc(s) + '</span>';
S.limit = 120;

/* ═════════════ register ═════════════ */
function regRows() {
  const q = lc(S.q);
  let ls = visibleLearners();
  if (S.fStatus) ls = ls.filter(l => S.fStatus === 'open' ? isActive(l) || l.status === 'Unaccounted For' : l.status === S.fStatus);
  if (S.fClass) ls = ls.filter(l => l.classId === S.fClass);
  if (q) ls = ls.filter(l => (fullName(l) + ' ' + l.id + ' ' + (l.guardian || '') + ' ' + (l.phone || '')).toLowerCase().indexOf(q) >= 0);
  return ls.sort((a, b) => lvIdx(lvFromClass(a.classId)) - lvIdx(lvFromClass(b.classId)) || nameKey(a).localeCompare(nameKey(b)));
}
function regList() {
  const ls = regRows(), shown = ls.slice(0, S.limit), ct = currentTerm(), tr = termRange(ct.term);
  const from = tr ? tr.start : addDays(today(), -60);
  return `<div class="lr-note" style="margin-bottom:6px">${ls.length} learner${ls.length === 1 ? '' : 's'}${ls.length > shown.length ? ', showing the first ' + shown.length : ''}</div>
  <div class="lr-wrap"><table class="lr-tbl"><thead><tr><th>Learner ID</th><th>Name</th><th>Sex</th><th>Age</th><th>Class</th><th>Status</th><th>Guardian phone</th><th>Term attendance</th><th></th></tr></thead><tbody>
  ${shown.map(l => { const st = attStats(l.id, from, today()); return `<tr><td style="font-family:monospace;font-size:11px">${esc(l.id)}</td><td><strong>${esc(fullName(l))}</strong></td><td>${esc(l.sex || '')}</td><td>${ageOn(l.dob)}</td><td>${esc(className(l.classId))}</td><td>${statusBadge(l.status)}</td><td>${esc(mask(l.phone))}</td><td>${st.pct == null ? '-' : st.pct + '%'}</td><td><button class="btn sm" data-a="open" data-p="${esc(l.id)}">Open</button></td></tr>`; }).join('') || `<tr><td colspan="9">${empty('No learners match.')}</td></tr>`}
  </tbody></table></div>${ls.length > shown.length ? '<div style="text-align:center;margin-top:8px"><button class="btn sm" data-a="more">Show more</button></div>' : ''}`;
}
TAB.reg = function () {
  const cs = myClasses(), a = isAdmin();
  return `<div class="card"><div class="ch"><div><div class="ct">Learner register</div><div class="cs">One record per learner from enrolment to exit. Open a learner to see the whole life cycle.</div></div>
    <div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn p sm" data-a="add"><i class="ti ti-user-plus"></i>Enrol learner</button><button class="btn sm" data-a="importOpen"><i class="ti ti-clipboard-text"></i>Paste list</button>${a ? '<button class="btn sm" data-a="promoteOpen"><i class="ti ti-arrow-up-circle"></i>Year-end promotion</button><button class="btn sm" data-a="exportOpen"><i class="ti ti-download"></i>Export</button>' : ''}</div></div>
  <div class="lr-bar"><input data-i="search" placeholder="Search name, ID or guardian…" value="${esc(S.q)}" style="min-width:200px;flex:1">
    <select data-c="fClass"><option value="">All my classes</option>${cs.map(c => `<option value="${c.id}"${S.fClass === c.id ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select>
    <select data-c="fStatus"><option value="">Any status</option><option value="open"${S.fStatus === 'open' ? ' selected' : ''}>Active and unaccounted</option>${STATUSES.map(s => `<option${S.fStatus === s ? ' selected' : ''}>${s}</option>`).join('')}</select></div>
  <div id="lr-reglist">${regList()}</div></div>`;
};
X.search = (p, el) => { S.q = el.value; S.limit = 120; $('lr-reglist').innerHTML = regList(); };
X.fClass = (p, el) => { S.fClass = el.value; S.limit = 120; $('lr-reglist').innerHTML = regList(); };
X.fStatus = (p, el) => { S.fStatus = el.value; S.limit = 120; $('lr-reglist').innerHTML = regList(); };
X.more = () => { S.limit += 200; $('lr-reglist').innerHTML = regList(); };

/* ═════════════ enrol / edit ═════════════ */
const FI = (id, label, val, extra) => `<div class="fl"><label>${label}</label><input id="${id}" value="${esc(val || '')}" ${extra || ''}></div>`;
const FS = (id, label, opts, val) => `<div class="fl"><label>${label}</label><select id="${id}">${opts.map(o => { const v = Array.isArray(o) ? o[0] : o, t = Array.isArray(o) ? o[1] : o; return `<option value="${esc(v)}"${String(v) === String(val) ? ' selected' : ''}>${esc(t)}</option>`; }).join('')}</select></div>`;
function learnerForm(l) {
  const isNew = !l, d = l || { sex: '', enrolDate: today(), consent: false, photoConsent: false, orphan: 'Not known', birthCert: 'No' };
  const cs = myClasses();
  return `<h3>${isNew ? 'Enrol a learner' : 'Edit ' + esc(fullName(l))}</h3>
  ${isNew ? '<div class="lr-note" style="margin-bottom:8px">A unique Learner ID is created when you save. It never changes.</div>' : '<div class="lr-note" style="margin-bottom:8px">Learner ID <strong style="font-family:monospace">' + esc(l.id) + '</strong> cannot be changed.</div>'}
  <div class="g3">${FI('f_first', 'First name *', d.first)}${FI('f_middle', 'Middle name', d.middle)}${FI('f_last', 'Surname *', d.last)}</div>
  <div class="g3">${FS('f_sex', 'Sex *', [['', 'Choose…'], ['Female', 'Female'], ['Male', 'Male']], d.sex)}${FI('f_dob', 'Date of birth *', d.dob, 'type="date"')}${FS('f_dobEst', 'Date of birth is', [['No', 'Exact'], ['Yes', 'An estimate']], d.dobEst ? 'Yes' : 'No')}</div>
  <div class="g3">${FS('f_class', 'Class *', [['', 'Choose…']].concat(cs.map(c => [c.id, c.name + ' (' + lvName(c.level) + ')'])), d.classId)}${FI('f_enrol', 'Enrolment date *', d.enrolDate, 'type="date"')}${FS('f_cert', 'Birth certificate', ['Yes', 'No', 'In process'], d.birthCert)}</div>
  <div class="g2">${FI('f_site', 'Community / learning centre', d.site)}${FI('f_lga', 'LGA / area', d.lga)}</div>
  <div class="g3">${FI('f_guardian', 'Parent or guardian *', d.guardian)}${FI('f_rel', 'Relationship', d.guardianRel, 'placeholder="mother, aunt…"')}${FI('f_hh', 'People in household', d.household, 'type="number" min="1" max="30"')}</div>
  <div class="g2">${FI('f_phone', 'Guardian phone *', d.phone, 'type="tel"')}${FI('f_phone2', 'Alternative contact', d.phone2, 'type="tel"')}</div>
  <div class="fl"><label>Home address * (enough detail for a home visit)</label><input id="f_address" value="${esc(d.address || '')}"></div>
  <div class="g2">${FS('f_orphan', 'Orphan status', ['None', 'One parent', 'Both parents', 'Not known'], d.orphan)}${FI('f_support', 'Learning or health support need (brief)', d.support)}</div>
  <div style="background:#f8fafc;border:1px solid var(--bd);border-radius:9px;padding:9px 11px;margin:6px 0 8px">
    <label style="display:flex;gap:8px;font-size:12px;align-items:flex-start;color:var(--nv)"><input type="checkbox" id="f_consent" ${d.consent ? 'checked' : ''} style="margin-top:2px"><span><strong>The parent or guardian has agreed</strong> that Slum2School keeps this learner's information for education and safeguarding, and has been told who can see it. *</span></label>
    <div class="g2" style="margin-top:6px">${FI('f_cdate', 'Date of consent', d.consentDate || today(), 'type="date"')}<label style="display:flex;gap:8px;font-size:12px;align-items:center;margin-top:18px"><input type="checkbox" id="f_photo" ${d.photoConsent ? 'checked' : ''}> Photos and stories allowed</label></div></div>
  <div style="display:flex;gap:7px;justify-content:flex-end"><button class="btn" data-a="closeM">Cancel</button><button class="btn p" data-a="saveLearner" data-p="${isNew ? '' : esc(l.id)}">Save</button></div>`;
}
X.closeM = () => closeModal();
X.add = () => { if (!myClasses().length) return bad('Add a class first (Setup)'); modal(learnerForm(null)); };
X.edit = id => { const l = learner(id); if (l) modal(learnerForm(l)); };
let dupOk = false;
X.saveLearner = id => {
  const g = mval, isNew = !id, old = isNew ? null : learner(id);
  const d = { first: g('f_first'), middle: g('f_middle'), last: g('f_last'), sex: g('f_sex'), dob: g('f_dob'), classId: g('f_class'), enrolDate: g('f_enrol') };
  if (!d.first || !d.last) return bad('Enter the first name and surname');
  if (!d.sex) return bad('Choose the sex');
  if (!d.dob) return bad('Enter the date of birth');
  if (d.dob > today()) return bad('Date of birth cannot be in the future');
  const age = ageOn(d.dob, d.enrolDate || today()); if (age < 2 || age > 25) return bad('Check the date of birth: that gives an age of ' + age);
  if (!d.classId) return bad('Choose a class');
  if (!canClass(d.classId)) return bad('You cannot place a learner in that class');
  if (!d.enrolDate) return bad('Enter the enrolment date');
  if (!g('f_guardian') || !g('f_phone') || !g('f_address')) return bad('Guardian, phone and address are needed for attendance follow-up');
  if (!g('f_consent')) return bad('Guardian consent must be recorded before the record can be saved');
  if (isNew && !dupOk) {
    const dup = allLearners().find(x => lc(x.first) === lc(d.first) && lc(x.last) === lc(d.last) && x.dob === d.dob);
    if (dup) { dupOk = true; return bad('A learner with this name and date of birth already exists (' + dup.id + '). Press Save again only if it is a different child.'); }
  }
  dupOk = false;
  const l = old || { id: newLearnerId(new Date(d.enrolDate).getFullYear()), status: 'Active', statusDate: d.enrolDate, entryLevel: lvFromClass(d.classId), createdAt: new Date().toISOString(), createdBy: me(), history: [] };
  if (old && old.classId !== d.classId) logEvent(l, 'Class change', className(old.classId) + ' to ' + className(d.classId));
  Object.assign(l, d, { dobEst: g('f_dobEst') === 'Yes', birthCert: g('f_cert'), site: g('f_site'), lga: g('f_lga'), guardian: g('f_guardian'), guardianRel: g('f_rel'), household: num(g('f_hh')), phone: g('f_phone'), phone2: g('f_phone2'), address: g('f_address'), orphan: g('f_orphan'), support: g('f_support'), consent: true, consentDate: g('f_cdate') || today(), photoConsent: !!g('f_photo') });
  l.level = lvFromClass(l.classId);
  if (isNew) logEvent(l, 'Enrolled', 'Joined ' + className(l.classId));
  saveLearner(l, isNew ? 'Enrolled learner' : 'Edited learner');
  closeModal(); tst(isNew ? fullName(l) + ' enrolled. ID ' + l.id : 'Saved');
  if (isNew) { modal(`<h3>Learner enrolled</h3><p style="font-size:13px">${esc(fullName(l))} now has the permanent Learner ID:</p><p style="font-size:22px;font-weight:700;font-family:monospace;color:var(--nv);text-align:center;margin:10px 0">${esc(l.id)}</p><p class="lr-note">Write this ID on the learner's file. Use it, not the name, whenever records are shared.</p><div style="display:flex;gap:7px;justify-content:flex-end"><button class="btn" data-a="add">Enrol another</button><button class="btn p" data-a="closeM">Done</button></div>`); }
  render();
};

/* ═════════════ profile ═════════════ */
X.open = id => {
  const l = learner(id); if (!l) return;
  audit('Viewed record', l.id, fullName(l));
  const ct = currentTerm(), tr = termRange(ct.term), st = attStats(l.id, tr ? tr.start : addDays(today(), -90), today()), ls = lastSeen(l.id), str = absStreak(l.id);
  const terms = learnerTerms(l.id).map(r => { const c = classes().concat(list('classes')).find(x => x.id === r.classId); const lv = c ? c.level : r.level; const calc = calcRec(r); return { r: r, calc: calc, cname: c ? c.name : (r.className || r.classId) }; });
  const cases = list('cases').filter(c => c.learnerId === l.id).sort((a, b) => a.start < b.start ? 1 : -1);
  const hhs = list('hh').filter(h => h.learnerId === l.id).sort((a, b) => a.session < b.session ? 1 : -1);
  const lv = leaverDue(l);
  const canEdit = canClass(l.classId) || (!isActive(l) && isAdmin());
  const row = (k, v) => `<tr><th style="width:38%;text-align:left">${k}</th><td>${v || '<span class="lr-note">-</span>'}</td></tr>`;
  modal(`<div style="display:flex;gap:12px;align-items:center;margin-bottom:8px"><div style="width:46px;height:46px;border-radius:50%;background:var(--nv);color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700">${esc(ini(fullName(l)))}</div>
    <div style="flex:1"><h3 style="margin:0">${esc(fullName(l))}</h3><div style="font-family:monospace;font-size:12px;color:var(--gr)">${esc(l.id)} · ${statusBadge(l.status)}</div></div></div>
    <div class="lr-wrap"><table class="lr-tbl">
    ${row('Class', esc(className(l.classId)) + (l.entryLevel ? ' <span class="lr-note">(entered at ' + esc(lvName(l.entryLevel)) + ')</span>' : ''))}
    ${row('Sex and age', esc(l.sex) + ', ' + ageOn(l.dob) + ' years' + (l.dobEst ? ' (date of birth estimated)' : ''))}
    ${row('Enrolled', nice(l.enrolDate))}
    ${row('Parent or guardian', esc(l.guardian) + (l.guardianRel ? ' (' + esc(l.guardianRel) + ')' : ''))}
    ${row('Phones', esc(l.phone) + (l.phone2 ? ' · ' + esc(l.phone2) : ''))}
    ${row('Address', esc(l.address) + (l.site ? ' · ' + esc(l.site) : ''))}
    ${row('Household', (l.household ? l.household + ' people · ' : '') + 'Orphan status: ' + esc(l.orphan || 'Not known'))}
    ${row('Support needs', esc(l.support))}
    ${row('Consent', 'Guardian consent ' + nice(l.consentDate) + (l.photoConsent ? ' · photos allowed' : ' · no photos'))}
    ${!isActive(l) ? row('Exit', esc(l.exitType || l.status) + ' on ' + nice(l.exitDate) + (l.exitReason ? ', ' + esc(l.exitReason) : '') + (l.destination ? '. Now: ' + esc(l.destination) : '')) : ''}
    </table></div>
    <h3 style="margin-top:12px">Attendance</h3>
    <div style="font-size:12px">Term ${ct.term}: <strong>${st.pct == null ? 'no register yet' : st.pct + '% present'}</strong> (${st.P} present, ${st.L} late, ${st.A} absent, ${st.E} excused) · Last seen ${ls ? nice(ls) : 'never recorded'}${str.n ? ' · <span style="color:var(--rd)">absent ' + str.n + ' school day' + (str.n === 1 ? '' : 's') + ' in a row</span>' : ''}</div>
    <h3 style="margin-top:12px">Academic record</h3>
    ${terms.length ? `<div class="lr-wrap"><table class="lr-tbl"><thead><tr><th>Session</th><th>Term</th><th>Class</th><th>Subjects</th><th>Average</th><th>Grade</th><th>Level</th></tr></thead><tbody>${terms.map(t => `<tr><td>${esc(t.r.session)}</td><td>${t.r.term}</td><td>${esc(t.cname)}</td><td>${t.calc.n}</td><td>${t.calc.avg == null ? '-' : t.calc.avg}</td><td>${t.calc.band ? t.calc.band.grade : '-'}</td><td>${t.calc.band ? esc(t.calc.band.level) : '-'}</td></tr>`).join('')}</tbody></table></div>` : '<div class="lr-note">No scores recorded yet.</div>'}
    <h3 style="margin-top:12px">Checks</h3>
    <div style="font-size:12px">${hhs.length ? 'Household updates: ' + hhs.map(h => esc(h.session) + ' (' + nice(h.date) + ')').join(', ') : 'No household update yet.'}</div>
    ${lv.length ? '<div style="font-size:12px;margin-top:4px">Leaver follow-up: ' + lv.map(d => d.m + ' months (due ' + nice(d.due) + '): ' + (d.done ? esc(d.done.outcome) : '<span style="color:var(--am)">not yet done</span>')).join(' · ') + '</div>' : ''}
    ${cases.length ? '<h3 style="margin-top:12px">Tracing</h3>' + cases.map(c => `<div style="font-size:12px">From ${nice(c.start)}: ${esc(c.status)}${c.outcome ? ' (' + esc(c.outcome.type) + ')' : ''}</div>`).join('') : ''}
    <h3 style="margin-top:12px">History</h3>
    <div style="font-size:11.5px;max-height:150px;overflow:auto">${(l.history || []).slice().reverse().map(h => `<div style="padding:2px 0;border-bottom:1px solid #f1f5f9"><strong>${nice(h.d)}</strong> ${esc(h.type)}${h.detail ? ': ' + esc(h.detail) : ''} <span class="lr-note">${esc(h.by || '')}</span></div>`).join('') || '<span class="lr-note">No history.</span>'}</div>
    <div style="display:flex;gap:7px;justify-content:flex-end;margin-top:12px;flex-wrap:wrap">
      ${canEdit && isActive(l) ? `<button class="btn" data-a="exitOpen" data-p="${esc(l.id)}">Record exit</button>` : ''}
      ${isAdmin() && !isActive(l) ? `<button class="btn" data-a="reinstate" data-p="${esc(l.id)}">Reinstate</button>` : ''}
      ${isAdmin() ? `<button class="btn" data-a="dupRemove" data-p="${esc(l.id)}" title="Only for a duplicate entry">Remove duplicate</button>` : ''}
      ${canEdit ? `<button class="btn p" data-a="edit" data-p="${esc(l.id)}">Edit</button>` : ''}<button class="btn" data-a="closeM">Close</button></div>`, true);
};

/* ═════════════ exit, reinstate, remove ═════════════ */
X.exitOpen = id => {
  const l = learner(id); if (!l) return;
  const last = lvFromClass(l.classId) === 'SSS3';
  modal(`<h3>Record exit: ${esc(fullName(l))}</h3><div class="lr-note" style="margin-bottom:8px">The record is kept. Follow-up calls are scheduled for 6 and 12 months after the exit date.</div>
    <div class="g2">${FS('x_type', 'Exit type *', EXIT_TYPES, last ? 'Graduated' : 'Withdrawn')}${FI('x_date', 'Exit date *', today(), 'type="date"')}</div>
    ${FI('x_reason', 'Reason *', last ? 'Completed SSS 3' : '')}${FI('x_dest', 'Where are they going? (school, training, work)', '')}
    <div style="display:flex;gap:7px;justify-content:flex-end"><button class="btn" data-a="closeM">Cancel</button><button class="btn p" data-a="exitSave" data-p="${esc(id)}">Save exit</button></div>`);
};
X.exitSave = id => {
  const l = learner(id); if (!l) return;
  const type = mval('x_type'), date = mval('x_date'), reason = mval('x_reason');
  if (!date || !reason) return bad('Enter the date and the reason');
  if (date > today()) return bad('The exit date cannot be in the future');
  l.prevStatus = l.status; l.lastClassId = l.classId; l.status = type; l.statusDate = date; l.exitDate = date; l.exitType = type; l.exitReason = reason; l.destination = mval('x_dest');
  logEvent(l, 'Exit: ' + type, reason + (l.destination ? ' → ' + l.destination : ''));
  saveLearner(l, 'Recorded exit');
  const c = caseOpenFor(l.id); if (c) closeCase(c, 'Closed', { type: 'Learner exited: ' + type, date: date });
  closeModal(); tst('Exit recorded'); render();
};
X.reinstate = id => {
  const l = learner(id); if (!l || !isAdmin()) return;
  if (!confirm('Reinstate ' + fullName(l) + ' as an active learner?')) return;
  l.status = 'Active'; l.statusDate = today(); ['exitDate', 'exitType', 'exitReason'].forEach(k => delete l[k]);
  logEvent(l, 'Reinstated', ''); saveLearner(l, 'Reinstated learner'); closeModal(); tst('Reinstated'); render();
};
X.dupRemove = id => {
  const l = learner(id); if (!l || !isAdmin()) return;
  if (!confirm('Remove ' + fullName(l) + ' (' + l.id + ') as a duplicate entry?\n\nThis hides the record everywhere. Use it only when the same child was entered twice.')) return;
  remove('learners', l.id); audit('Removed duplicate record', l.id, fullName(l)); closeModal(); tst('Removed', 'ti-trash'); render();
};

/* ═════════════ paste a list ═════════════ */
X.importOpen = () => {
  if (!myClasses().length) return bad('Add a class first (Setup)');
  modal(`<h3>Paste a list of learners</h3><div class="lr-note" style="margin-bottom:6px">One learner per line, separated by tabs or commas, from Excel or Google Sheets. Columns in this order:<br><strong>First name, Surname, Sex (F/M), Date of birth (YYYY-MM-DD or DD/MM/YYYY), Class name, Guardian, Phone, Address</strong></div>
   <textarea id="i_txt" rows="9" style="width:100%;border:1.5px solid var(--bd);border-radius:8px;padding:8px;font-size:12px;font-family:monospace" placeholder="Ada, Okoro, F, 2016-03-14, Primary 3 - Makoko, Mrs Okoro, 08012345678, 12 Water St Makoko"></textarea>
   <label style="display:flex;gap:8px;font-size:12px;margin:8px 0;align-items:flex-start"><input type="checkbox" id="i_cons" style="margin-top:2px"><span>I confirm the parent or guardian of <strong>every</strong> learner listed has agreed to their information being kept.</span></label>
   <div id="i_res" class="lr-note"></div>
   <div style="display:flex;gap:7px;justify-content:flex-end"><button class="btn" data-a="closeM">Cancel</button><button class="btn" data-a="importCheck">Check</button><button class="btn p" data-a="importGo">Import</button></div>`, true);
};
function parseImport() {
  const txt = mval('i_txt'), mine = myClasses(), out = [], errs = [];
  txt.split(/\r?\n/).map(s => s.trim()).filter(Boolean).forEach((line, i) => {
    const c = line.split(/\t|,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(x => x.trim().replace(/^"|"$/g, ''));
    if (/^first/i.test(c[0])) return;
    const n = i + 1; const sex = /^f/i.test(c[2] || '') ? 'Female' : /^m/i.test(c[2] || '') ? 'Male' : '';
    let dob = c[3] || ''; const m = /^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/.exec(dob); if (m) dob = m[3] + '-' + p2(+m[2]) + '-' + p2(+m[1]);
    const cl = mine.find(x => lc(x.name) === lc(c[4])) || mine.find(x => lc(x.name).indexOf(lc(c[4])) >= 0 && c[4]);
    const e = [];
    if (!c[0] || !c[1]) e.push('name'); if (!sex) e.push('sex'); if (!/^\d{4}-\d{2}-\d{2}$/.test(dob) || dob > today() || ageOn(dob) < 2 || ageOn(dob) > 25) e.push('date of birth'); if (!cl) e.push('class not found'); if (!c[5] || !c[6] || !c[7]) e.push('guardian, phone or address');
    if (allLearners().some(x => lc(x.first) === lc(c[0]) && lc(x.last) === lc(c[1]) && x.dob === dob)) e.push('already exists');
    if (e.length) errs.push('Line ' + n + ' (' + esc(c[0] + ' ' + c[1]) + '): ' + e.join(', ')); else out.push({ first: c[0], last: c[1], sex: sex, dob: dob, classId: cl.id, guardian: c[5], phone: c[6], address: c[7] });
  });
  return { ok: out, errs: errs };
}
X.importCheck = () => { const r = parseImport(); const el = modalEl && modalEl.querySelector('#i_res'); if (el) el.innerHTML = `<strong style="color:var(--gn)">${r.ok.length} ready to import</strong>${r.errs.length ? '<br><span style="color:var(--rd)">' + r.errs.length + ' need fixing:</span><br>' + r.errs.slice(0, 15).join('<br>') : ''}`; };
X.importGo = () => {
  if (!mval('i_cons')) return bad('Tick the consent confirmation first');
  const r = parseImport(); if (!r.ok.length) return bad('Nothing valid to import');
  r.ok.forEach(d => {
    const l = Object.assign({ id: newLearnerId(new Date().getFullYear()), status: 'Active', statusDate: today(), enrolDate: today(), entryLevel: lvFromClass(d.classId), level: lvFromClass(d.classId), consent: true, consentDate: today(), photoConsent: false, orphan: 'Not known', birthCert: 'No', createdAt: new Date().toISOString(), createdBy: me(), history: [] }, d);
    logEvent(l, 'Enrolled', 'Imported into ' + className(l.classId)); saveLearner(l);
  });
  audit('Imported learners', '', r.ok.length + ' records');
  closeModal(); tst(r.ok.length + ' learners enrolled' + (r.errs.length ? ', ' + r.errs.length + ' skipped' : '')); render();
};

/* ═════════════ year-end promotion ═════════════ */
X.promoteOpen = () => {
  const cs = classes(); if (!cs.length) return bad('No classes yet');
  S.pFrom = S.pFrom || cs[0].id;
  modal(`<h3>Year-end promotion</h3><div class="lr-note" style="margin-bottom:8px">Moves a whole class up at the end of the session. Pick the class to move, check each learner, then apply. Every move is kept in the learner's history.</div>
    <div class="g2"><div class="fl"><label>Move learners from</label><select id="p_from" data-c="pFrom">${cs.map(c => `<option value="${c.id}"${S.pFrom === c.id ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select></div><div class="fl"><label>into</label><select id="p_to"></select></div></div>
    <div id="p_list"></div><div style="display:flex;gap:7px;justify-content:flex-end;margin-top:10px"><button class="btn" data-a="closeM">Cancel</button><button class="btn p" data-a="promoteGo">Apply</button></div>`, true);
  drawPromote();
};
function drawPromote() {
  const from = cls(S.pFrom); if (!from) return;
  const nl = nextLevel(from.level), dests = classes().filter(c => c.level === nl);
  const sel = modalEl.querySelector('#p_to'); sel.innerHTML = nl ? (dests.length ? dests.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('') : '<option value="">(no class at next level: add it in Setup)</option>') : '<option value="">(graduating: SSS 3 is the last class)</option>';
  const ct = currentTerm(), pm = CFG().passMark;
  modalEl.querySelector('#p_list').innerHTML = `<div class="lr-wrap" style="max-height:340px;overflow:auto"><table class="lr-tbl"><thead><tr><th>Learner</th><th>Latest average</th><th>Decision</th></tr></thead><tbody>${rosterOf(from.id).map(l => {
    const all = learnerTerms(l.id), last = all[all.length - 1], avg = last ? calcRec(last, subjectsFor(from.level)).avg : null;
    const def = !nl ? 'grad' : (avg != null && avg < pm) ? 'rep' : 'up';
    return `<tr data-l="${esc(l.id)}"><td>${esc(fullName(l))}</td><td>${avg == null ? '-' : avg}</td><td><select class="lr-in p_dec"><option value="up"${def === 'up' ? ' selected' : ''}>Promote</option><option value="rep"${def === 'rep' ? ' selected' : ''}>Repeat this class</option><option value="grad"${def === 'grad' ? ' selected' : ''}>Graduate</option><option value="stay">Leave for now</option></select></td></tr>`; }).join('') || '<tr><td colspan="3">' + empty('No active learners in this class.') + '</td></tr>'}</tbody></table></div>`;
}
X.pFrom = (p, el) => { S.pFrom = el.value; drawPromote(); };
X.promoteGo = () => {
  const from = cls(S.pFrom), to = mval('p_to'); let up = 0, rep = 0, grad = 0;
  const rows = [...modalEl.querySelectorAll('#p_list tr[data-l]')];
  if (!rows.length) return bad('No learners to move');
  if (rows.some(r => r.querySelector('.p_dec').value === 'up') && !to) return bad('Choose the class to promote into');
  if (!confirm('Apply these decisions for ' + rows.length + ' learners?')) return;
  rows.forEach(r => {
    const l = learner(r.dataset.l), d = r.querySelector('.p_dec').value; if (!l) return;
    if (d === 'up') { logEvent(l, 'Promoted', className(l.classId) + ' to ' + className(to)); l.classId = to; l.level = lvFromClass(to); up++; saveLearner(l); }
    else if (d === 'rep') { logEvent(l, 'Repeated class', className(l.classId)); rep++; saveLearner(l); }
    else if (d === 'grad') { l.lastClassId = l.classId; l.status = 'Graduated'; l.statusDate = today(); l.exitDate = today(); l.exitType = 'Graduated'; l.exitReason = 'Completed ' + lvName(from.level); logEvent(l, 'Graduated', 'Completed ' + lvName(from.level)); grad++; saveLearner(l); }
  });
  audit('Year-end promotion', from.id, up + ' promoted, ' + rep + ' repeat, ' + grad + ' graduated');
  closeModal(); tst(up + ' promoted, ' + rep + ' repeating, ' + grad + ' graduated'); render();
};

/* ═════════════ export (admin, logged) ═════════════ */
X.exportOpen = () => modal(`<h3>Export the learner register</h3><div class="lr-note" style="margin-bottom:8px">Exports leave the protected system, so each one is recorded in the audit log. Use the anonymised version for reports and sharing.</div>
  <div style="display:flex;flex-direction:column;gap:8px"><button class="btn p" data-a="exportGo" data-p="anon" style="text-align:left"><strong>Anonymised</strong> - Learner ID, sex, age, class, status. No names, phones or addresses.</button>
  <button class="btn" data-a="exportGo" data-p="full" style="text-align:left"><strong>Full register</strong> - everything, including names and contacts. Keep it secure and delete it after use.</button></div>
  <div style="text-align:right;margin-top:10px"><button class="btn" data-a="closeM">Close</button></div>`);
const csvq = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
function download(name, text) {
  const blob = new Blob(['﻿' + text], { type: 'text/csv;charset=utf-8' }), a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 600);
}
X.exportGo = p => {
  if (!isAdmin()) return;
  const ls = allLearners().sort((a, b) => nameKey(a).localeCompare(nameKey(b))), anon = p === 'anon';
  const head = anon ? ['Learner ID', 'Sex', 'Age', 'Class', 'Level', 'Status', 'Enrolled', 'Exit date', 'Exit type'] : ['Learner ID', 'First name', 'Middle name', 'Surname', 'Sex', 'Date of birth', 'Class', 'Level', 'Status', 'Enrolled', 'Exit date', 'Exit type', 'Guardian', 'Relationship', 'Phone', 'Alternative contact', 'Address', 'Community', 'LGA', 'Household size', 'Orphan status', 'Support need', 'Consent date'];
  const rows = ls.map(l => anon ? [l.id, l.sex, ageOn(l.dob), className(l.classId), lvName(l.level), l.status, l.enrolDate, l.exitDate, l.exitType] : [l.id, l.first, l.middle, l.last, l.sex, l.dob, className(l.classId), lvName(l.level), l.status, l.enrolDate, l.exitDate, l.exitType, l.guardian, l.guardianRel, l.phone, l.phone2, l.address, l.site, l.lga, l.household, l.orphan, l.support, l.consentDate]);
  download('S2S-learners-' + (anon ? 'anonymised-' : 'full-') + today() + '.csv', [head].concat(rows).map(r => r.map(csvq).join(',')).join('\r\n'));
  audit('Exported register', anon ? 'anonymised' : 'full', ls.length + ' records'); closeModal(); tst('Export downloaded. It has been logged.', 'ti-download');
};
