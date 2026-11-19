/* ═══════════════════════════════════════════════════════════════════════════
   Learner Records · sample data: 100 learners in 10 classes. Edit or delete them like real ones.
   Everything is flagged sample, so one button removes it all.
   ═══════════════════════════════════════════════════════════════════════════ */
const SAMPLE_CLASSES = [['EC', 'Early Class', 'Makoko'], ['P1', 'Primary 1', 'Makoko'], ['P3', 'Primary 3', 'Epe'], ['P5', 'Primary 5', 'Epe'], ['P6', 'Primary 6', 'Badagry'], ['JSS1', 'JSS 1', 'Makoko'], ['JSS2', 'JSS 2', 'Epe'], ['JSS3', 'JSS 3', 'Badagry'], ['SSS1', 'SSS 1', 'Makoko'], ['SSS3', 'SSS 3', 'Epe']];
const F_NAMES = ['Ada', 'Bola', 'Chidi', 'Dayo', 'Efe', 'Femi', 'Gift', 'Hauwa', 'Ife', 'Jide', 'Kemi', 'Lola', 'Musa', 'Ngozi', 'Obi', 'Peace', 'Qudus', 'Remi', 'Sade', 'Tobi', 'Uche', 'Vera', 'Wale', 'Yemi', 'Zainab', 'Amina', 'Bayo', 'Chika', 'Deji', 'Emeka', 'Funmi', 'Gbenga', 'Halima', 'Ibrahim', 'Joy', 'Kunle', 'Lanre', 'Mercy', 'Nneka', 'Ola'];
const L_NAMES = ['Adeyemi', 'Balogun', 'Okafor', 'Ibrahim', 'Eze', 'Adebayo', 'Nwosu', 'Bello', 'Ogunleye', 'Okoro', 'Lawal', 'Obi', 'Musa', 'Afolabi', 'Chukwu', 'Danjuma', 'Ojo', 'Olawale', 'Umar', 'Akpan', 'Salami', 'Okonkwo', 'Yusuf', 'Agbaje', 'Fashola'];
const STREETS = ['Water Street', 'Market Road', 'Church Lane', 'Lagoon Close', 'School Road', 'Canal Street', 'Jetty Road'];
const LEVEL_AGE = { EC: 4, P1: 6, P3: 8, P5: 10, P6: 11, JSS1: 12, JSS2: 13, JSS3: 14, SSS1: 15, SSS3: 17 };
function rngS(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function sampleCount() {
  const n = {}; ['learners', 'classes'].forEach(c => { n[c] = list(c).filter(d => d.sample).length; }); return n;
}
function sampleHTML() {
  const n = sampleCount();
  return `<div class="card"><div class="ch"><div><div class="ct">Sample data</div><div class="cs">100 learners in 10 classes, with registers and scores. Edit or delete like real records.</div></div></div>
   <div style="display:flex;gap:7px;flex-wrap:wrap"><button class="btn p" data-a="sampleLoad"><i class="ti ti-database-plus"></i>Load 100 sample learners</button>${n.learners ? '<button class="btn" data-a="sampleDelete"><i class="ti ti-trash"></i>Delete all sample data</button>' : ''}</div>
   <div class="lr-note" style="margin-top:8px">${n.learners ? n.learners + ' sample learners in ' + n.classes + ' classes are loaded.' : 'No sample data loaded.'} Real records are never touched.</div></div>`;
}
X.sampleLoad = () => {
  if (!isSuper()) return bad('Only the Super Admin can load sample data');
  if (sampleCount().learners && !confirm('Reload sample data? Your edits to it are lost.')) return;
  const R = rngS(4242), ct = currentTerm(), session = ct.session, prev = prevSession(session);
  const t0 = new Date(); const days = []; for (let i = 1; days.length < 15 && i < 40; i++) { const d = new Date(t0); d.setDate(d.getDate() - i); const k = dkey(d); if (isSchoolDay(k)) days.push(k); } days.reverse();
  const cls10 = SAMPLE_CLASSES.map(c => { const id = 'SAMPLE-' + c[0]; put('classes', id, { id: id, name: c[1] + ' - ' + c[2], level: c[0], site: c[2], archived: false, sample: true }); return { id: id, level: c[0], name: c[1] + ' - ' + c[2], site: c[2] }; });
  let seq = 0;
  cls10.forEach((c, ci) => {
    const ids = [];
    for (let i = 0; i < 10; i++) {
      seq++; const f = F_NAMES[(seq * 7 + ci) % F_NAMES.length], l = L_NAMES[(seq * 11 + ci * 3) % L_NAMES.length], female = (seq % 2) === 0;
      const yr = new Date().getFullYear() - LEVEL_AGE[c.level] - (R() < 0.3 ? 1 : 0), dob = yr + '-' + p2(1 + Math.floor(R() * 12)) + '-' + p2(1 + Math.floor(R() * 28));
      const lid = newLearnerId(2026);
      ids.push(lid);
      put('learners', lid, { id: lid, first: f, last: l, sex: female ? 'Female' : 'Male', dob: dob, dobEst: R() < 0.15, birthCert: ['Yes', 'No', 'In process'][Math.floor(R() * 3)], classId: c.id, level: c.level, entryLevel: c.level, enrolDate: '2026-09-14', status: 'Active', statusDate: '2026-09-14', site: c.site, lga: c.site, guardian: (female ? 'Mrs ' : 'Mr ') + l, guardianRel: ['Mother', 'Father', 'Aunt', 'Grandparent'][Math.floor(R() * 4)], phone: '070000' + String(seq).padStart(5, '0'), phone2: R() < 0.5 ? '071000' + String(seq).padStart(5, '0') : '', address: (1 + Math.floor(R() * 60)) + ' ' + STREETS[Math.floor(R() * STREETS.length)] + ', ' + c.site, household: 3 + Math.floor(R() * 7), orphan: R() < 0.12 ? 'One parent' : 'None', support: '', consent: true, consentDate: '2026-09-10', photoConsent: R() < 0.3, history: [{ t: new Date().toISOString(), d: '2026-09-14', type: 'Enrolled', detail: 'Joined ' + c.name, by: 'Sample' }], createdAt: new Date().toISOString(), createdBy: 'sample', sample: true });
    }
    // registers: ~8% absence; learner 9 of the first two classes absent every day (starts a tracing case)
    days.forEach(d => { const x = {}; ids.forEach((id, i) => { if ((ci < 2 && i === 9) || R() < 0.07) x[id] = (R() < 0.25) ? 'E' : 'A'; else if (R() < 0.05) x[id] = 'L'; }); put('att', c.id + '|' + d, { id: c.id + '|' + d, classId: c.id, date: d, r: ids.slice(), x: x, n: {}, by: 'sample', name: 'Sample', at: new Date().toISOString(), sample: true }); });
    // scores: last session end of term (previous class), this term mid-term
    const subs = subjectsFor(c.level), pl = lvIdx(c.level) > 0 ? LEVELS[lvIdx(c.level) - 1] : null;
    ids.forEach((id, i) => {
      const ab = 40 + R() * 45, rec = (sessn, term, per, level, className, noise, partial) => {
        const s = {}; subs.slice(0, 9).forEach(sub => { const a = Math.max(15, Math.min(98, ab + (R() - 0.5) * 24 + noise)); const f = a / 100; const v = [0, 1, 2, 3].map(() => Math.round(Math.min(10, f * 10 + (R() - 0.5) * 3))); v.push(partial ? null : Math.round(Math.min(60, f * 60 + (R() - 0.5) * 8))); s[sub] = v.map(x => x == null ? null : Math.max(0, x)); });
        const key = scId(sessn, term, per, id); put('scores', key, { id: key, session: sessn, term: term, per: per, learnerId: id, classId: c.id, level: level, className: className, s: s, sample: true, by: 'sample' });
      };
      if (pl) rec(prev, 3, 'E', pl.k, pl.n, 0, false);
      rec(session, ct.term, 'M', c.level, c.name, (R() - 0.4) * 10, true);
    });
  });
  scanTracing(true); audit('Loaded sample data', '', '100 learners'); tst('100 sample learners loaded'); render();
};
X.sampleDelete = () => {
  if (!isSuper()) return; const n = sampleCount();
  if (!confirm('Delete ' + n.learners + ' sample learners? Real records stay.')) return;
  const sl = new Set(list('learners').filter(l => l.sample).map(l => l.id)); let k = 0;
  ['learners', 'classes', 'att', 'scores', 'checks', 'subs', 'cases', 'hh', 'leaver'].forEach(col => list(col).forEach(d => { if (d.sample || (d.learnerId && sl.has(d.learnerId)) || (col === 'cases' && sl.has(d.learnerId))) { remove(col, d.id); k++; } }));
  audit('Deleted sample data', '', k + ' records'); tst('Sample data deleted', 'ti-trash'); render();
};
/* deleting a single record: any administrator can delete a learner (also used for sample learners) */
X.deleteLearner = id => {
  const l = learner(id); if (!l) return; if (!isAdmin()) return bad('Only administrators delete records');
  if (!confirm('Delete ' + fullName(l) + ' and their scores and checks?')) return;
  ['scores', 'checks', 'hh', 'leaver', 'cases'].forEach(col => list(col).forEach(d => { if (d.learnerId === id) remove(col, d.id); }));
  remove('learners', id); audit('Deleted learner', id, fullName(l)); closeModal(); tst('Deleted', 'ti-trash'); render();
};
