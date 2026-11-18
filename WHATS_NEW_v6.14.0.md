# What's new in v6.14.0 (18 November 2026)

## Printing fix: logo cut off
Office printers cannot print to the very edge of the paper, which cut the logo (it sits 3 mm from the
top edge, as in the company document). Every company-format print (requisition, payroll, attendance
reports and the new learner documents) now asks **How are you printing?**
* **Office printer (recommended)**: keeps the full-page photo, and moves the logo, text and footer slightly
  inward (about 11 mm from the edge) so nothing is cut.
* **Save as PDF or borderless printer**: the exact company positions.
Tick "Remember my choice" to stop being asked. **Requisitions > Print setting** changes it later.
In the print window choose paper A4, margins None, scale 100%, and tick Background graphics.

## Learner Records (new, sidebar: Learner Records)
One system that follows every learner from Early Class to SSS 3, from enrolment to exit.

* **One record, one unique ID.** Each learner gets a permanent Learner ID (S2S-26-K7M3QXA) that never
  changes and is never reused. The last character is a check character, so a mistyped ID is caught.
  The record holds the whole life cycle: enrolment, class changes, promotion, repeat, exit and where
  they went. Enrol one by one or paste a list. Duplicates are caught. Guardian consent is required.
* **Daily attendance.** Teachers take the register for their class every school day (Present, Late,
  Absent, Excused, with a reason). Missing registers show as overdue tasks.
* **Weekly returns.** Teachers submit the week; the records administrator accepts it or sends it back.
  An all-classes board shows who has and has not submitted.
* **Broadsheet.** Teachers key in CA and exam scores for every subject. Totals, grade, academic level
  (Advanced, Proficient, Competent, Developing, Basic, Beginning) and class position work themselves
  out. The grading bands, subjects per level, marks and pass mark are set under Setup. Landscape print.
* **Comparison.** For a class or one learner: now against the previous term, or against the same term
  last session in the previous class, with the change per learner and per subject.
* **Monthly verification, termly roll call, annual household update, leaver follow-up at 6 and 12
  months.** Each has a task list, a status per class, and print.
* **30-day tracing protocol.** A case opens by itself when a learner misses 5 school days in a row without
  a reason. It walks through call, second call, home visit, community enquiries, escalation and a
  decision at day 30. Unresolved cases become **Unaccounted for**, which stays on the register until the
  learner is found. An **annual accountability check** lists learners who can no longer be accounted for.
* **Data protection.** One data dictionary (every field, its meaning and allowed values) and a set of
  data-handling procedures (draft until the Executive Director approves them). Teachers see only their
  classes. Phone numbers are partly hidden in lists. Every view of a record, edit, export and print is in the
  audit log. Exports are for records administrators only, with an anonymised option.

### Who can use it
HR, the Executive Director and Admins see everything. Teachers are added under **Setup > Teachers and
classes** and see only their own classes.

### Setting it up
1. Setup > Classes: **Add a class for every level**, then rename or add classes per centre.
2. Setup > Teachers and classes: add each teacher and tick their classes.
3. Setup > Calendar: check the term dates.
4. Enrol learners (Learners tab).

### Works offline
Records are stored on the device first and upload by themselves when there is a connection. To bring
every teacher's records together in the cloud, run `supabase/13_v614_learner_records.sql` once in the
Supabase SQL Editor. The database then enforces who can see which class.

### Open for you to decide
* The data-handling procedures need the Executive Director's approval (Data and privacy tab).
* Name the Data Protection Officer and set the retention period after the follow-up period. Until it is set, nothing is deleted.
