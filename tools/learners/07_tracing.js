/* ═══════════════════════════════════════════════════════════════════════════
   Learner Records · 30-day tracing protocol, watch list, unaccounted-for register, annual check
   ═══════════════════════════════════════════════════════════════════════════ */
const trSub = () => S.sub.trace || 'cases';
S.trF = S.trF || 'Open';
const stepDone = (c, n) => c.steps && c.steps['s' + n] && c.steps['s' + n].done;
function stepState(c, st) { if (stepDone(c, st.n)) return 'done'; const day = caseDay(c); return day >= st.day ? 'late' : day >= st.day - 2 ? 'soon' : 'later'; }
const caseBadge = c => c.status === 'Open' ? '<span class="bdg ba">Open</span>' : c.status === 'Unaccounted' ? '<span class="bdg br">Unaccounted for</span>' : '<span class="bdg bg">' + esc(c.status) + '</span>';

function casesHTML() {
  scanTracing(false);
  let cs = list('cases').filter(c => canClass(c.classId));
  if (S.trF === 'Open') cs = cs.filter(c => c.status === 'Open'); else if (S.trF === 'Closed') cs = cs.filter(c => c.status !== 'Open');
  cs.sort((a, b) => a.start < b.start ? 1 : -1);
  return `<div class="card"><div class="ch"><div><div class="ct">Tracing cases</div><div class="cs">A case opens by itself when a learner misses ${CFG().traceDays} school days in a row without a reason. It then follows the 30-day protocol.</div></div></div>
   <div class="lr-bar"><select class="lr-in" data-c="trF">${['Open', 'Closed', 'All'].map(x => `<option${S.trF === x ? ' selected' : ''}>${x}</option>`).join('')}</select><span class="lr-note">${cs.length} case${cs.length === 1 ? '' : 's'}</span></div>
   <div class="lr-wrap"><table class="lr-tbl"><thead><tr><th>Learner</th><th>Class</th><th>Started</th><th>Day</th><th style="min-width:120px">30-day clock</th><th>Next step</th><th>Status</th><th></th></tr></thead><tbody>
   ${cs.map(c => { const l = learner(c.learnerId), day = caseDay(c), next = TRACE_STEPS.find(s => !stepDone(c, s.n)); return `<tr><td>${l ? esc(fullName(l)) : esc(c.learnerId)}<div class="lr-note">${esc(c.learnerId)}</div></td><td>${esc(className(c.classId))}</td><td>${nice(c.start)}<div class="lr-note">${esc(c.trigger)}</div></td><td>${c.status === 'Open' ? day : '-'}</td><td>${c.status === 'Open' ? pbar(Math.min(100, Math.round(day / 30 * 100))).replace('var(--gn)', 'var(--am)') : ''}</td><td>${c.status === 'Open' && next ? (day >= next.day ? '<span style="color:var(--rd);font-weight:600">' : '<span>') + esc(next.t) + '</span><div class="lr-note">due day ' + next.day + '</div>' : '-'}</td><td>${caseBadge(c)}${c.back && c.status === 'Open' ? '<div class="lr-note" style="color:var(--gn)">Seen ' + nice(c.back) + '</div>' : ''}</td><td><button class="btn sm p" data-a="caseOpen" data-p="${esc(c.id)}">Open</button></td></tr>`; }).join('') || `<tr><td colspan="8">${empty(S.trF === 'Open' ? 'No open tracing cases.' : 'No cases.')}</td></tr>`}
   </tbody></table></div></div>`;
}
X.trF = (p, el) => { S.trF = el.value; render(); };
X.trSub = p => { S.sub.trace = p; render(); };

function caseModal(id) {
  const c = get('cases', id); if (!c) return; const l = learner(c.learnerId), day = caseDay(c), open = c.status === 'Open';
  const tel = n => n ? `<a href="tel:${esc(String(n).replace(/\s/g, ''))}" style="color:var(--nv);font-weight:600">${esc(n)}</a>` : '';
  modal(`<div style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start"><div><h3 style="margin:0">${l ? esc(fullName(l)) : esc(c.learnerId)}</h3><div class="lr-note">${esc(c.learnerId)} · ${esc(className(c.classId))} · case from ${nice(c.start)} · ${esc(c.trigger)}</div></div>${caseBadge(c)}</div>
   ${l ? `<div style="background:#f8fafc;border:1px solid var(--bd);border-radius:9px;padding:8px 11px;margin:9px 0;font-size:12px"><strong>${esc(l.guardian || '')}</strong>${l.guardianRel ? ' (' + esc(l.guardianRel) + ')' : ''} · ${tel(l.phone)} ${l.phone2 ? '· ' + tel(l.phone2) : ''}<br>${esc(l.address || '')}${l.site ? ', ' + esc(l.site) : ''}</div>` : ''}
   ${open ? `<div style="margin:8px 0"><div style="display:flex;justify-content:space-between;font-size:12px"><strong>Day ${day} of 30</strong><span class="lr-note">${day > 30 ? 'The 30 days are over' : (30 - day) + ' days left'}</span></div>${pbar(Math.min(100, Math.round(day / 30 * 100))).replace('var(--gn)', day > 30 ? 'var(--rd)' : 'var(--am)')}</div>` : ''}
   ${open && c.back ? `<div style="background:#f0fdf4;border:1px solid #86efac;border-radius:9px;padding:8px 11px;margin:8px 0;font-size:12px;color:#166534">The learner was recorded present on ${nice(c.back)}. <button class="btn sm p" data-a="caseClose" data-p="${esc(id)}|Located|Back in class">Close: back in class</button></div>` : ''}
   <h3 style="margin-top:10px">Protocol steps</h3>
   ${TRACE_STEPS.map(st => { const s = c.steps && c.steps['s' + st.n], state = stepState(c, st); const col = state === 'done' ? 'var(--gn)' : state === 'late' ? 'var(--rd)' : state === 'soon' ? 'var(--am)' : '#cbd5e1'; return `<div style="display:flex;gap:10px;padding:8px 0;border-bottom:1px solid #f1f5f9"><div style="width:26px;height:26px;border-radius:50%;background:${col};color:#fff;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;flex:none">${state === 'done' ? '✓' : st.n}</div>
     <div style="flex:1;font-size:12px"><strong>${esc(st.t)}</strong> <span class="lr-note">by day ${st.day} (${nice(addDays(c.start, st.day))})</span><div class="lr-note">${esc(st.d)}</div>
     ${s && s.done ? `<div style="margin-top:3px;font-size:11.5px"><span class="bdg bg">${nice(s.date)}</span> <strong>${esc(s.outcome || '')}</strong> ${esc(s.note || '')} <span class="lr-note">${esc(s.name || '')}</span></div>` : ''}</div>
     ${open ? `<div><button class="btn sm${s && s.done ? '' : ' p'}" data-a="stepOpen" data-p="${esc(id)}|${st.n}">${s && s.done ? 'Edit' : 'Record'}</button></div>` : ''}</div>`; }).join('')}
   ${c.outcome ? `<div style="margin-top:9px;font-size:12px"><strong>Outcome:</strong> ${esc(c.outcome.type)} on ${nice(c.outcome.date)}. ${esc(c.outcome.note || '')}</div>` : ''}
   <div style="display:flex;gap:7px;justify-content:flex-end;margin-top:12px;flex-wrap:wrap"><button class="btn" data-a="casePrint" data-p="${esc(id)}"><i class="ti ti-printer"></i>Print report</button>
   ${open ? `<button class="btn" data-a="caseClose" data-p="${esc(id)}|Located|Transferred to another school">Transferred</button><button class="btn" data-a="caseClose" data-p="${esc(id)}|Located|Withdrawn, family confirmed">Withdrawn</button><button class="btn" data-a="caseClose" data-p="${esc(id)}|Unaccounted|Not found">${day >= 30 ? 'Unaccounted for' : 'Mark unaccounted'}</button>` : ''}<button class="btn" data-a="closeM">Close</button></div>`, true);
}
X.caseOpen = id => caseModal(id);
X.stepOpen = p => {
  const [id, n] = p.split('|'), c = get('cases', id), st = TRACE_STEPS.find(s => s.n === +n), cur = (c.steps && c.steps['s' + n]) || {};
  modal(`<h3>Step ${n}: ${esc(st.t)}</h3><div class="lr-note" style="margin-bottom:8px">${esc(st.d)}</div>
   <div class="g2">${FI('s_date', 'Date done *', cur.date || today(), 'type="date"')}${FS('s_out', 'Result *', ['Spoke to the guardian', 'No answer', 'Learner seen', 'Family has moved', 'Learner is ill', 'Learner has transferred', 'Information received from others', 'Escalated', 'Other'], cur.outcome || 'No answer')}</div>
   ${FI('s_note', 'What was said or found *', cur.note)}
   <label style="display:flex;gap:8px;font-size:12px;margin:6px 0;align-items:center"><input type="checkbox" id="s_seen"> The learner was seen or is back in school on this date</label>
   <div style="display:flex;gap:7px;justify-content:flex-end"><button class="btn" data-a="stepBack" data-p="${esc(id)}">Cancel</button><button class="btn p" data-a="stepSave" data-p="${p}">Save step</button></div>`);
};
X.stepBack = id => caseModal(id);
X.stepSave = p => {
  const [id, n] = p.split('|'), c = get('cases', id); if (!mval('s_date') || !mval('s_note')) return bad('Enter the date and what was said or found');
  c.steps = c.steps || {}; c.steps['s' + n] = { done: true, date: mval('s_date'), outcome: mval('s_out'), note: mval('s_note'), by: me(), name: meName(), at: new Date().toISOString() };
  if (mval('s_seen')) { c.outcome = Object.assign({}, c.outcome || {}, { seenOn: mval('s_date') }); }
  put('cases', id, c); audit('Tracing step recorded', c.learnerId, 'Step ' + n);
  if (mval('s_seen')) { tst('Recorded. The learner was seen, so you can close the case.'); } else tst('Step recorded');
  caseModal(id);
};
X.caseClose = p => {
  const [id, status, type] = p.split('|'), c = get('cases', id); if (!c) return;
  const day = caseDay(c);
  if (status === 'Unaccounted' && day < 30 && !confirm('Only ' + day + ' days have passed. The protocol allows marking a learner unaccounted for at day 30. Mark now anyway?')) return;
  const note = prompt(status === 'Unaccounted' ? 'Summary of everything done to find the learner:' : 'Details (where is the learner, who confirmed it):', '') || '';
  if (!note.trim()) return bad('A short note is required to close a case');
  c.steps = c.steps || {}; if (!c.steps.s6) c.steps.s6 = { done: true, date: today(), outcome: type, note: note, by: me(), name: meName() };
  closeCase(c, status === 'Located' ? 'Located' : 'Unaccounted', { type: type, date: today(), note: note, seenOn: (c.outcome && c.outcome.seenOn) || (type === 'Back in class' ? today() : null) });
  tst(status === 'Located' ? 'Case closed' : 'Marked unaccounted for. The Executive Director should be informed.', status === 'Located' ? 'ti-check' : 'ti-alert-triangle'); closeModal(); render();
};
X.casePrint = id => {
  const c = get('cases', id), l = learner(c.learnerId); if (!c) return;
  const rows = TRACE_STEPS.map(st => { const s = c.steps && c.steps['s' + st.n]; return [st.n, esc(st.t) + ' (day ' + st.day + ')', s ? nice(s.date) : '-', s ? esc(s.outcome || '') : 'Not done', s ? esc(s.note || '') : '', s ? esc(s.name || '') : '']; });
  printPortrait('TRACING CASE REPORT: ' + (l ? fullName(l) : c.learnerId).toUpperCase(), c.learnerId + '  ·  ' + className(c.classId), ptable([20, 130, 50, 90, 170, 70], ['S/N', 'STEP', 'DATE', 'RESULT', 'WHAT WAS SAID OR FOUND', 'BY'], rows),
    'Case started ' + nice(c.start) + ' (' + c.trigger + '). Status: ' + c.status + (c.outcome ? '. Outcome: ' + c.outcome.type + ' on ' + nice(c.outcome.date) + '. ' + (c.outcome.note || '') : '') + '. Contains personal information about a child. Share only with the Education Manager, the Safeguarding Lead and the Executive Director.', ['Class teacher', 'Education Manager', 'Executive Director']);
};

/* ═════════════ watch list ═════════════ */
function watchHTML() {
  const w = tracingWatch().sort((a, b) => b.streak.n - a.streak.n);
  return `<div class="card"><div class="ch"><div><div class="ct">Watch list</div><div class="cs">Learners with a run of absences. Tracing starts automatically at ${CFG().traceDays} unexplained school days in a row.</div></div></div>
  <div class="lr-wrap"><table class="lr-tbl"><thead><tr><th>Learner</th><th>Class</th><th>Absent in a row</th><th>Since</th><th>Last seen</th><th></th></tr></thead><tbody>
  ${w.map(x => `<tr><td>${esc(fullName(x.l))}</td><td>${esc(className(x.l.classId))}</td><td><strong style="color:${x.soft ? 'var(--am)' : 'var(--rd)'}">${x.streak.n}</strong> school day${x.streak.n === 1 ? '' : 's'} (${x.streak.unexcused} unexplained)</td><td>${nice(x.start)}</td><td>${nice(lastSeen(x.l.id))}</td><td><button class="btn sm${x.soft ? '' : ' p'}" data-a="watchOpen" data-p="${esc(x.l.id)}|${x.start}">Start tracing</button></td></tr>`).join('') || `<tr><td colspan="6">${empty('No one is on the watch list.')}</td></tr>`}</tbody></table></div></div>`;
}
X.watchOpen = p => { const [id, start] = p.split('|'), l = learner(id); const c = openCase(l, start, 'manual', 'Opened from the watch list'); S.sub.trace = 'cases'; render(); caseModal(c.id); };

/* ═════════════ unaccounted-for register ═════════════ */
function unaccHTML() {
  const ls = visibleLearners().filter(l => l.status === 'Unaccounted For').sort((a, b) => a.statusDate < b.statusDate ? 1 : -1);
  return `<div class="card"><div class="ch"><div><div class="ct">Unaccounted for</div><div class="cs">Learners the 30-day tracing did not find. They stay on the register until they are located.</div></div></div>
  <div class="lr-wrap"><table class="lr-tbl"><thead><tr><th>Learner</th><th>Last class</th><th>Since</th><th>Last seen</th><th>Guardian</th><th></th></tr></thead><tbody>
  ${ls.map(l => `<tr><td>${esc(fullName(l))}<div class="lr-note">${esc(l.id)}</div></td><td>${esc(className(l.classId))}</td><td>${nice(l.statusDate)}</td><td>${nice(lastSeen(l.id))}</td><td>${esc(l.guardian || '')}<div class="lr-note">${esc(l.phone || '')}</div></td><td><button class="btn sm p" data-a="locate" data-p="${esc(l.id)}">Located</button></td></tr>`).join('') || `<tr><td colspan="6">${empty('No learners are unaccounted for.')}</td></tr>`}</tbody></table></div></div>`;
}
X.locate = id => {
  const l = learner(id); if (!l) return;
  modal(`<h3>${esc(fullName(l))} has been located</h3><div class="g2">${FI('o_date', 'Date found *', today(), 'type="date"')}${FS('o_st', 'Now', ['Active', 'Transferred out', 'Withdrawn'], 'Active')}</div>${FI('o_note', 'Where, and who confirmed it *', '')}
   <div style="display:flex;gap:7px;justify-content:flex-end"><button class="btn" data-a="closeM">Cancel</button><button class="btn p" data-a="locateSave" data-p="${esc(id)}">Save</button></div>`);
};
X.locateSave = id => {
  const l = learner(id); if (!l || !mval('o_date') || !mval('o_note')) return bad('Enter the date and where they were found');
  l.status = mval('o_st'); l.statusDate = mval('o_date'); if (l.status !== 'Active') { l.exitDate = mval('o_date'); l.exitType = l.status; l.exitReason = 'Located after tracing: ' + mval('o_note'); l.lastClassId = l.classId; }
  logEvent(l, 'Located', mval('o_note')); saveLearner(l, 'Learner located');
  list('cases').filter(c => c.learnerId === id && c.status === 'Unaccounted').forEach(c => { c.status = 'Located'; c.outcome = { type: 'Located later', date: mval('o_date'), note: mval('o_note') }; put('cases', c.id, c); });
  closeModal(); tst('Recorded'); render();
};

/* ═════════════ annual accountability check ═════════════ */
S.anF = S.anF || 'Not accounted';
function annualHTML() {
  const rows = annualCheck(S.session), last = get('checks', 'annual|' + S.session);
  const cnt = { 'Accounted': 0, 'Partly': 0, 'Not accounted': 0 }; rows.forEach(r => cnt[r.state]++);
  const shown = rows.filter(r => S.anF === 'All' || r.state === S.anF).sort((a, b) => nameKey(a.l).localeCompare(nameKey(b.l)));
  return `<div class="card"><div class="ch"><div><div class="ct">Annual accountability check</div><div class="cs">Finds learners who can no longer be accounted for. A learner is <strong>accounted for</strong> when they attended in the last 30 days of the term (or were seen at a roll call) <em>and</em> their household was updated this session.</div></div></div>
  <div class="lr-bar">${sessSelect(S.session, 'scSess')}<button class="btn sm p" data-a="anRun"><i class="ti ti-player-play"></i>Run the check</button>${last ? '<span class="lr-note">Last run ' + nice(last.date) + ' by ' + esc(last.name || '') + '</span>' : ''}<button class="btn sm" data-a="anPrint" style="margin-left:auto"><i class="ti ti-printer"></i>Print</button></div>
  <div class="lr-kpis"><div class="lr-kpi"><b style="color:var(--gn)">${cnt['Accounted']}</b><span>Accounted for</span></div><div class="lr-kpi"><b style="color:var(--am)">${cnt['Partly']}</b><span>Seen, household update missing</span></div><div class="lr-kpi"><b style="color:var(--rd)">${cnt['Not accounted']}</b><span>Not accounted for</span></div></div>
  <div class="lr-bar"><select class="lr-in" data-c="anF">${['Not accounted', 'Partly', 'Accounted', 'All'].map(x => `<option${S.anF === x ? ' selected' : ''}>${x}</option>`).join('')}</select>${S.anF === 'Not accounted' && cnt['Not accounted'] ? '<button class="btn sm" data-a="anCases">Open tracing cases for all of these</button>' : ''}</div>
  <div class="lr-wrap"><table class="lr-tbl"><thead><tr><th>Learner</th><th>Class</th><th>Last seen</th><th>Attended recently</th><th>Roll call seen</th><th>Household updated</th><th>Result</th></tr></thead><tbody>
  ${shown.map(r => `<tr><td>${esc(fullName(r.l))}</td><td>${esc(className(r.l.classId))}</td><td>${nice(r.seen)}</td><td>${r.recent ? '✓' : '✗'}</td><td>${r.roll ? '✓' : '✗'}</td><td>${r.hh ? '✓' : '✗'}</td><td><span class="bdg ${r.state === 'Accounted' ? 'bg' : r.state === 'Partly' ? 'ba' : 'br'}">${r.state}</span></td></tr>`).join('') || `<tr><td colspan="7">${empty('Nobody in this group.')}</td></tr>`}</tbody></table></div></div>`;
}
X.anF = (p, el) => { S.anF = el.value; render(); };
X.anRun = () => {
  const rows = annualCheck(S.session), cnt = { 'Accounted': 0, 'Partly': 0, 'Not accounted': 0 }; rows.forEach(r => cnt[r.state]++);
  put('checks', 'annual|' + S.session, { id: 'annual|' + S.session, kind: 'annual', session: S.session, date: today(), counts: cnt, by: me(), name: meName(), classId: '' });
  audit('Ran annual accountability check', S.session, JSON.stringify(cnt)); tst('Annual check run: ' + cnt['Not accounted'] + ' not accounted for', 'ti-map-search'); render();
};
X.anCases = () => {
  const rows = annualCheck(S.session).filter(r => r.state === 'Not accounted' && !caseOpenFor(r.l.id)); if (!rows.length) return bad('Every one of them already has an open case');
  if (!confirm('Open a 30-day tracing case for ' + rows.length + ' learner' + (rows.length === 1 ? '' : 's') + '?')) return;
  rows.forEach(r => openCase(r.l, today(), 'annual check', 'Not accounted for in the ' + S.session + ' annual check'));
  tst(rows.length + ' tracing cases opened'); S.sub.trace = 'cases'; render();
};
X.anPrint = () => {
  const rows = annualCheck(S.session).filter(r => r.state !== 'Accounted').sort((a, b) => nameKey(a.l).localeCompare(nameKey(b.l))).map((r, i) => [i + 1, esc(fullName(r.l)), esc(className(r.l.classId)), nice(r.seen), r.recent ? 'Yes' : 'No', r.roll ? 'Yes' : 'No', r.hh ? 'Yes' : 'No', r.state]);
  printPortrait('ANNUAL ACCOUNTABILITY CHECK: ' + S.session, 'LEARNERS NOT FULLY ACCOUNTED FOR', ptable([20, 120, 90, 56, 50, 50, 56, 70], ['S/N', 'LEARNER', 'CLASS', 'LAST SEEN', '~RECENT', '~ROLL CALL', '~HOUSEHOLD', 'RESULT'], rows), 'Contains personal information about children. Restricted to the records administrator and the Executive Director.', ['Records administrator', 'Executive Director']);
};

TAB.trace = function () {
  const sub = trSub(), btn = (k, t, n) => `<button class="btn sm${sub === k ? ' p' : ''}" data-a="trSub" data-p="${k}">${t}${n ? ' <span class="bdg br" style="margin-left:3px">' + n + '</span>' : ''}</button>`;
  const w = tracingWatch().filter(x => !x.soft).length, open = openCases().filter(c => canClass(c.classId)).length, ua = visibleLearners().filter(l => l.status === 'Unaccounted For').length;
  return `<div style="display:flex;gap:6px;margin-bottom:10px;flex-wrap:wrap">${btn('cases', 'Tracing cases', open)}${btn('watch', 'Watch list', w)}${btn('unacc', 'Unaccounted for', ua)}${btn('annual', 'Annual check')}</div>` +
    (sub === 'watch' ? watchHTML() : sub === 'unacc' ? unaccHTML() : sub === 'annual' ? annualHTML() : casesHTML());
};
