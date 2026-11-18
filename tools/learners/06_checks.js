/* ═══════════════════════════════════════════════════════════════════════════
   Learner Records · monthly verification, termly roll call, annual household update, leaver follow-up
   ═══════════════════════════════════════════════════════════════════════════ */
S.vm = S.vm || ymOf(today());
const chkSub = () => S.sub.checks || 'ver';
const subBadge = s => !s ? '<span class="bdg bn">Not submitted</span>' : s.status === 'Returned' ? '<span class="bdg br">Returned</span>' : '<span class="bdg bg">Submitted ' + nice(s.at) + '</span>';
const months = () => { const o = []; for (let i = 0; i < 8; i++) o.push(ymOf(addMonths(ymOf(today()) + '-01', -i))); return o; };
const HOW = ['In class', 'Phone call', 'Home visit', 'Message'];

/* what is being ticked, per kind */
const KINDS = {
  ver: { title: 'Monthly learner verification', help: 'Once a month confirm that every learner is still enrolled and attending.', opts: [['V', 'Verified, attending'], ['N', 'Not attending'], ['U', 'Cannot confirm']], period: () => S.vm, label: p => monthLabel(p) },
  roll: { title: 'Termly roll call', help: 'Once a term see every learner, in person or by video, and record them.', opts: [['S', 'Seen'], ['K', 'Absent, reason known'], ['X', 'Absent, reason unknown']], period: () => termPeriod(S.session, S.term), label: p => p.replace('|T', ', Term ') }
};
function checkProgress(kind, period, classId) {
  const ros = rosterOf(classId), done = ros.filter(l => getChk(kind, period, l.id)).length;
  return { n: ros.length, done: done };
}
function boardFor(kind, period) {
  const rows = myClasses().map(c => {
    const pr = checkProgress(kind, period, c.id), sub = getSub(kind, period, c.id);
    const issues = rosterOf(c.id).filter(l => { const k = getChk(kind, period, l.id); return k && (k.status === 'N' || k.status === 'U' || k.status === 'X'); }).length;
    return `<tr><td><strong>${esc(c.name)}</strong></td><td>${pr.done}/${pr.n}</td><td style="min-width:90px">${pbar(pct(pr.done, pr.n))}</td><td>${issues ? '<span class="bdg ba">' + issues + ' to follow up</span>' : '-'}</td><td>${subBadge(sub)}</td><td><button class="btn sm" data-a="chkOpen" data-p="${c.id}">Open</button></td></tr>`;
  }).join('');
  return `<div class="card"><div class="ch"><div class="ct">All classes: ${esc(KINDS[kind].label(period))}</div></div><div class="lr-wrap"><table class="lr-tbl"><thead><tr><th>Class</th><th>Done</th><th></th><th>Follow-up</th><th>Submission</th><th></th></tr></thead><tbody>${rows || `<tr><td colspan="6">${empty('No classes.')}</td></tr>`}</tbody></table></div></div>`;
}
X.chkOpen = id => { S.classId = id; render(); };

function checkHTML(kind) {
  if (!S.classId) return noClass();
  const K = KINDS[kind], period = K.period(), ros = rosterOf(S.classId), sub = getSub(kind, period, S.classId), pr = checkProgress(kind, period, S.classId);
  const rowsH = ros.map(l => {
    const k = getChk(kind, period, l.id) || {}, st = k.status;
    const bad = st === 'N' || st === 'U' || st === 'X', cs = caseOpenFor(l.id);
    return `<tr><td>${esc(fullName(l))}<div class="lr-note" style="font-family:monospace">${esc(l.id)}</div></td>
     <td><div class="lr-seg">${K.opts.map(o => `<button class="${o[0]}${st === o[0] ? ' on' : ''}" data-a="chkSet" data-p="${kind}|${esc(l.id)}|${o[0]}" title="${esc(o[1])}">${o[0]}</button>`).join('')}</div></td>
     <td>${kind === 'ver' ? `<select class="lr-in" data-c="chkHow" data-p="${esc(l.id)}">${['', ...HOW].map(h => `<option${k.how === h ? ' selected' : ''}>${h}</option>`).join('')}</select>` : ''}</td>
     <td><input class="lr-in" data-c="chkNote" data-p="${kind}|${esc(l.id)}" value="${esc(k.note || '')}" placeholder="${bad ? 'What happened? What next?' : 'Note'}" style="width:100%;min-width:140px"></td>
     <td>${bad ? (cs ? '<span class="bdg ba">Tracing open</span>' : `<button class="btn sm" data-a="chkTrace" data-p="${esc(l.id)}">Start tracing</button>`) : ''}</td></tr>`;
  }).join('');
  return `${isAdmin() ? boardFor(kind, period) : ''}<div class="card"><div class="ch"><div><div class="ct">${K.title}</div><div class="cs">${K.help}</div></div></div>
  <div class="lr-bar">${classSelect('', S.classId, 'attClass')}${kind === 'ver' ? `<select class="lr-in" data-c="vmSel">${months().map(m => `<option value="${m}"${m === S.vm ? ' selected' : ''}>${monthLabel(m)}</option>`).join('')}</select>` : sessSelect(S.session, 'scSess') + termSelect(S.term, 'scTerm')}
   <button class="btn sm" data-a="chkAll" data-p="${kind}">${kind === 'ver' ? 'All verified' : 'All seen'}</button><span>${subBadge(sub)}</span><span class="lr-note">${pr.done}/${pr.n} recorded</span></div>
  ${sub && sub.status === 'Returned' ? '<div class="lr-note" style="color:var(--rd)">Returned for correction: ' + esc(sub.reviewNote || '') + '</div>' : ''}
  <div class="lr-wrap"><table class="lr-tbl"><thead><tr><th>Learner</th><th>${kind === 'ver' ? 'V verified · N not attending · U cannot confirm' : 'S seen · K absent, reason known · X absent, unknown'}</th><th>${kind === 'ver' ? 'How' : ''}</th><th>Note</th><th></th></tr></thead><tbody>${rowsH || `<tr><td colspan="5">${empty('No active learners in this class.')}</td></tr>`}</tbody></table></div>
  <div style="display:flex;gap:7px;justify-content:flex-end;margin-top:10px;flex-wrap:wrap"><button class="btn" data-a="chkPrint" data-p="${kind}"><i class="ti ti-printer"></i>Print</button>${isAdmin() && sub && sub.status === 'Submitted' ? '<button class="btn" data-a="chkReturn" data-p="' + kind + '">Return for correction</button>' : ''}<button class="btn p" data-a="chkSubmit" data-p="${kind}"${pr.done < pr.n || !pr.n ? ' disabled style="opacity:.5"' : ''}><i class="ti ti-send"></i>Submit</button></div></div>`;
}
X.vmSel = (p, el) => { S.vm = el.value; render(); };
function writeChk(kind, learnerId, patch) {
  const K = KINDS[kind], period = K.period(), l = learner(learnerId); if (!l || !canClass(l.classId)) return;
  const cur = getChk(kind, period, learnerId) || { id: chkId(kind, period, learnerId), kind: kind, period: period, learnerId: learnerId, classId: l.classId };
  Object.assign(cur, patch, { date: today(), by: me() });
  cur.seen = (cur.status === 'S') || (cur.status === 'V' && (cur.how === 'In class' || cur.how === 'Home visit'));
  put('checks', cur.id, cur); return cur;
}
X.chkSet = p => { const [kind, id, st] = p.split('|'); const cur = getChk(kind, KINDS[kind].period(), id); writeChk(kind, id, { status: st, how: (cur && cur.how) || (kind === 'ver' && st === 'V' ? 'In class' : '') }); render(); };
X.chkNote = (p, el) => { const [kind, id] = p.split('|'); if (getChk(kind, KINDS[kind].period(), id)) writeChk(kind, id, { note: el.value.trim() }); else tst('Choose a status first', 'ti-info-circle'); };
X.chkHow = (p, el) => { if (getChk('ver', S.vm, p)) { writeChk('ver', p, { how: el.value }); } else tst('Choose a status first', 'ti-info-circle'); };
X.chkAll = kind => { const st = kind === 'ver' ? 'V' : 'S'; rosterOf(S.classId).forEach(l => { if (!getChk(kind, KINDS[kind].period(), l.id)) writeChk(kind, l.id, { status: st, how: kind === 'ver' ? 'In class' : '' }); }); render(); };
X.chkSubmit = kind => {
  const period = KINDS[kind].period(), pr = checkProgress(kind, period, S.classId); if (pr.done < pr.n) return bad('Record every learner first');
  const issues = rosterOf(S.classId).filter(l => { const k = getChk(kind, period, l.id); return k && (k.status === 'N' || k.status === 'U' || k.status === 'X') && !k.note; });
  if (issues.length) return bad('Add a note for ' + fullName(issues[0].l || issues[0]) + (issues.length > 1 ? ' and ' + (issues.length - 1) + ' more' : '') + ' (what happened, what next)');
  const id = subId(kind, period, S.classId);
  put('subs', id, { id: id, kind: kind, period: period, classId: S.classId, status: 'Submitted', by: me(), name: meName(), at: new Date().toISOString() });
  tst('Submitted'); render();
};
X.chkReturn = kind => { const s = getSub(kind, KINDS[kind].period(), S.classId); if (!s) return; const n = prompt('What needs correcting?'); if (!n) return; s.status = 'Returned'; s.reviewNote = n; s.reviewedBy = me(); put('subs', s.id, s); tst('Returned'); render(); };
X.chkTrace = id => { const l = learner(id); if (!l) return; openCase(l, today(), 'verification', 'Raised from a verification or roll call'); tst('Tracing case opened'); X.go('trace||' + l.classId); };
X.chkPrint = kind => {
  const period = KINDS[kind].period(), c = cls(S.classId), ros = rosterOf(S.classId), K = KINDS[kind];
  const rows = ros.map((l, i) => { const k = getChk(kind, period, l.id) || {}; const o = K.opts.find(x => x[0] === k.status); return [i + 1, esc(fullName(l)), esc(l.id), o ? esc(o[1]) : 'Not recorded', esc(k.how || ''), esc(k.note || '')]; });
  printPortrait(K.title.toUpperCase() + ': ' + K.label(period).toUpperCase(), (c ? c.name : '').toUpperCase(), ptable([20, 130, 80, 100, 60, 160], ['S/N', 'LEARNER', 'LEARNER ID', 'RESULT', 'HOW', 'NOTE'], rows), '', ['Class teacher', 'Records administrator']);
};

/* ═════════════ annual household update ═════════════ */
function hhHTML() {
  if (!S.classId) return noClass();
  const ros = rosterOf(S.classId), done = ros.filter(l => hhOf(S.session, l.id)).length;
  const board = isAdmin() ? `<div class="card"><div class="ch"><div class="ct">All classes: ${esc(S.session)}</div></div><div class="lr-wrap"><table class="lr-tbl"><thead><tr><th>Class</th><th>Households updated</th><th></th><th></th></tr></thead><tbody>${myClasses().map(c => { const r = rosterOf(c.id), d = r.filter(l => hhOf(S.session, l.id)).length; return `<tr><td><strong>${esc(c.name)}</strong></td><td>${d}/${r.length}</td><td style="min-width:110px">${pbar(pct(d, r.length))}</td><td><button class="btn sm" data-a="chkOpen" data-p="${c.id}">Open</button></td></tr>`; }).join('')}</tbody></table></div></div>` : '';
  return `${board}<div class="card"><div class="ch"><div><div class="ct">Annual household update</div><div class="cs">Once a session, confirm each learner's guardian, contacts, address and household with the family.</div></div></div>
   <div class="lr-bar">${classSelect('', S.classId, 'attClass')}${sessSelect(S.session, 'scSess')}<span class="lr-note">${done}/${ros.length} households updated</span><div style="flex:1;min-width:90px">${pbar(pct(done, ros.length))}</div><button class="btn sm" data-a="hhPrint"><i class="ti ti-printer"></i>Print list</button></div>
   <div class="lr-wrap"><table class="lr-tbl"><thead><tr><th>Learner</th><th>Guardian</th><th>Phone</th><th>Updated</th><th></th></tr></thead><tbody>
   ${ros.map(l => { const h = hhOf(S.session, l.id); return `<tr><td>${esc(fullName(l))}</td><td>${esc(l.guardian || '')}</td><td>${esc(mask(l.phone))}</td><td>${h ? '<span class="bdg bg">' + nice(h.date) + '</span><div class="lr-note">' + esc(h.how || '') + '</div>' : '<span class="bdg ba">Pending</span>'}</td><td style="white-space:nowrap"><button class="btn sm${h ? '' : ' p'}" data-a="hhOpen" data-p="${esc(l.id)}">${h ? 'Edit' : 'Update'}</button>${h ? '' : ` <button class="btn sm" data-a="hhSame" data-p="${esc(l.id)}" title="Everything confirmed as it is">No change</button>`}</td></tr>`; }).join('') || `<tr><td colspan="5">${empty('No active learners.')}</td></tr>`}
   </tbody></table></div></div>`;
}
X.hhOpen = id => {
  const l = learner(id), h = hhOf(S.session, id); if (!l) return;
  modal(`<h3>Household update: ${esc(fullName(l))}</h3><div class="lr-note" style="margin-bottom:8px">${esc(S.session)}. Check each detail with the parent or guardian and correct anything that has changed.</div>
   <div class="g2">${FI('h_guardian', 'Parent or guardian', l.guardian)}${FI('h_rel', 'Relationship', l.guardianRel)}</div>
   <div class="g2">${FI('h_phone', 'Phone', l.phone, 'type="tel"')}${FI('h_phone2', 'Alternative contact', l.phone2, 'type="tel"')}</div>
   ${FI('h_address', 'Home address', l.address)}
   <div class="g3">${FI('h_hh', 'People in household', l.household, 'type="number" min="1" max="30"')}${FS('h_orphan', 'Orphan status', ['None', 'One parent', 'Both parents', 'Not known'], l.orphan || 'Not known')}${FS('h_how', 'Confirmed by', ['Phone call', 'Home visit', 'School meeting', 'Message'], (h && h.how) || 'Phone call')}</div>
   ${FI('h_support', 'Learning or health support need (brief)', l.support)}${FI('h_note', 'Notes (anything that changed)', h ? h.note : '')}
   <label style="display:flex;gap:8px;font-size:12px;margin:6px 0"><input type="checkbox" id="h_ok"> I confirmed these details with the family</label>
   <div style="display:flex;gap:7px;justify-content:flex-end"><button class="btn" data-a="closeM">Cancel</button><button class="btn p" data-a="hhSave" data-p="${esc(id)}">Save update</button></div>`);
};
function saveHH(id, d, how, note) {
  const l = learner(id); if (!l) return; const before = JSON.stringify([l.guardian, l.phone, l.phone2, l.address, l.household, l.orphan]);
  Object.assign(l, d); const changed = before !== JSON.stringify([l.guardian, l.phone, l.phone2, l.address, l.household, l.orphan]);
  if (changed) logEvent(l, 'Household details changed', 'Annual update ' + S.session);
  saveLearner(l);
  const key = S.session + '|' + id;
  put('hh', key, { id: key, session: S.session, learnerId: id, classId: l.classId, date: today(), how: how, note: note || '', changed: changed, by: me(), name: meName(), data: { guardian: l.guardian, phone: l.phone, address: l.address, household: l.household } });
}
X.hhSave = id => {
  if (!mval('h_ok')) return bad('Tick that you confirmed the details with the family');
  if (!mval('h_guardian') || !mval('h_phone') || !mval('h_address')) return bad('Guardian, phone and address are needed');
  saveHH(id, { guardian: mval('h_guardian'), guardianRel: mval('h_rel'), phone: mval('h_phone'), phone2: mval('h_phone2'), address: mval('h_address'), household: num(mval('h_hh')), orphan: mval('h_orphan'), support: mval('h_support') }, mval('h_how'), mval('h_note'));
  closeModal(); tst('Household updated'); render();
};
X.hhSame = id => { if (!confirm('Confirm that the guardian, phone and address on file are all still correct?')) return; saveHH(id, {}, 'Confirmed, no change', ''); tst('Confirmed'); render(); };
X.hhPrint = () => {
  const c = cls(S.classId), rows = rosterOf(S.classId).map((l, i) => { const h = hhOf(S.session, l.id); return [i + 1, esc(fullName(l)), esc(l.guardian || ''), esc(l.phone || ''), h ? nice(h.date) : 'Pending', h ? esc(h.how || '') : '']; });
  printPortrait('ANNUAL HOUSEHOLD UPDATE: ' + S.session, (c ? c.name : '').toUpperCase(), ptable([20, 130, 110, 80, 70, 100], ['S/N', 'LEARNER', 'GUARDIAN', 'PHONE', 'UPDATED', 'CONFIRMED BY'], rows), 'Contains personal information. Keep it secure and shred after use.', ['Class teacher']);
};

/* ═════════════ leaver follow-up (6 and 12 months) ═════════════ */
S.lvF = S.lvF || 'open';
const OUTCOMES = ['In school', 'Training or apprenticeship', 'Working', 'Not in school or work', 'Relocated', 'Unreachable', 'Deceased'];
function leaverHTML() {
  const ls = visibleLearners().filter(l => !isActive(l) && l.exitDate && l.status !== 'Unaccounted For');
  const rows = []; ls.forEach(l => leaverDue(l).forEach(d => rows.push({ l: l, d: d, left: diff(today(), d.due) })));
  const f = S.lvF, shown = rows.filter(r => f === 'all' ? true : f === 'done' ? r.d.done : !r.d.done && r.left <= 45).sort((a, b) => a.d.due < b.d.due ? -1 : 1);
  return `<div class="card"><div class="ch"><div><div class="ct">Leaver follow-up</div><div class="cs">Six and twelve months after a learner leaves, contact them or the family and record what they are doing now.</div></div></div>
  <div class="lr-bar"><select class="lr-in" data-c="lvF"><option value="open"${f === 'open' ? ' selected' : ''}>Due now or soon</option><option value="done"${f === 'done' ? ' selected' : ''}>Completed</option><option value="all"${f === 'all' ? ' selected' : ''}>All</option></select><span class="lr-note">${rows.filter(r => !r.d.done && r.left < 0).length} overdue</span></div>
  <div class="lr-wrap"><table class="lr-tbl"><thead><tr><th>Former learner</th><th>Left</th><th>Follow-up</th><th>Due</th><th>Result</th><th></th></tr></thead><tbody>
  ${shown.map(r => `<tr><td>${esc(fullName(r.l))}<div class="lr-note">${esc(r.l.id)}</div></td><td>${nice(r.l.exitDate)}<div class="lr-note">${esc(r.l.exitType || '')}</div></td><td>${r.d.m} months</td><td>${nice(r.d.due)} ${!r.d.done ? (r.left < 0 ? '<span class="bdg br">Overdue</span>' : r.left < 15 ? '<span class="bdg ba">Soon</span>' : '') : ''}</td><td>${r.d.done ? '<span class="bdg bg">' + esc(r.d.done.outcome) + '</span><div class="lr-note">' + nice(r.d.done.date) + ' · ' + esc(r.d.done.how || '') + '</div>' : '-'}</td><td><button class="btn sm${r.d.done ? '' : ' p'}" data-a="lvOpen" data-p="${esc(r.l.id)}|${r.d.m}">${r.d.done ? 'Edit' : 'Record'}</button></td></tr>`).join('') || `<tr><td colspan="6">${empty(rows.length ? 'Nothing due in this view.' : 'No learners have left yet.')}</td></tr>`}
  </tbody></table></div></div>`;
}
X.lvF = (p, el) => { S.lvF = el.value; render(); };
X.lvOpen = p => {
  const [id, m] = p.split('|'), l = learner(id), cur = leaverOf(m, id) || {}; if (!l) return;
  modal(`<h3>${m}-month follow-up: ${esc(fullName(l))}</h3><div class="lr-note" style="margin-bottom:8px">Left on ${nice(l.exitDate)} (${esc(l.exitType || '')}). Reach them or the guardian on ${esc(l.phone || 'the number on file')}${l.phone2 ? ' or ' + esc(l.phone2) : ''}.</div>
   <div class="g2">${FS('l_out', 'What are they doing now? *', OUTCOMES, cur.outcome || 'In school')}${FI('l_date', 'Date of contact *', cur.date || today(), 'type="date"')}</div>
   <div class="g2">${FS('l_how', 'How reached', ['Phone call', 'Home visit', 'Message', 'Through a relative'], cur.how || 'Phone call')}${FI('l_dest', 'Name of school, training or workplace', cur.dest || l.destination)}</div>
   ${FI('l_note', 'Notes (support needed, new contact details)', cur.note)}
   <div style="display:flex;gap:7px;justify-content:flex-end"><button class="btn" data-a="closeM">Cancel</button><button class="btn p" data-a="lvSave" data-p="${p}">Save</button></div>`);
};
X.lvSave = p => {
  const [id, m] = p.split('|'), l = learner(id); if (!l) return; const date = mval('l_date'); if (!date) return bad('Enter the date of contact');
  const out = mval('l_out'), key = m + '|' + id;
  put('leaver', key, { id: key, m: +m, learnerId: id, classId: l.lastClassId || l.classId, date: date, outcome: out, how: mval('l_how'), dest: mval('l_dest'), note: mval('l_note'), by: me(), name: meName() });
  if (mval('l_dest')) l.destination = mval('l_dest');
  if (out === 'Deceased') { l.status = 'Deceased'; l.statusDate = date; }
  logEvent(l, m + '-month follow-up', out + (mval('l_dest') ? ': ' + mval('l_dest') : '')); saveLearner(l, 'Recorded leaver follow-up');
  closeModal(); tst('Follow-up saved'); render();
};

TAB.checks = function () {
  defaultsFromCalendar();
  const sub = chkSub(), btn = (k, t) => `<button class="btn sm${sub === k ? ' p' : ''}" data-a="chkSub" data-p="${k}">${t}</button>`;
  const body = sub === 'ver' ? checkHTML('ver') : sub === 'roll' ? checkHTML('roll') : sub === 'hh' ? hhHTML() : leaverHTML();
  return `<div style="display:flex;gap:6px;margin-bottom:10px;flex-wrap:wrap">${btn('ver', 'Monthly verification')}${btn('roll', 'Termly roll call')}${btn('hh', 'Household update')}${btn('leaver', 'Leaver follow-up')}</div>${body}`;
};
X.chkSub = p => { S.sub.checks = p; render(); };
