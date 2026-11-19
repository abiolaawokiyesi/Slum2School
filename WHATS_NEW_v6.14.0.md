# v6.14.0 (18-19 Nov 2026)

## Daily Tracker (new, sidebar)
Based on the Daily Goal and Performance Tracker workbook.
- **Today:** up to any number of tasks, each with Q1-Q4, done %, evidence link, status, blocker. Score = weighted completion. Target 80%. Cleared = 80%+ and manager approved.
- **Week:** weekly plan and a Mon-Fri summary. **Month:** calendar of scores and totals.
- **Team** (managers, HR, ED, Super Admin): day, week or month view, approval queue, print.
- **Staff list** (HR, ED, Super Admin): add, edit, copy and delete staff. **Load sample data** adds the 16 staff from the workbook with 45 days of tasks. **Delete sample data** removes it.
- Reuse: copy last day, copy last week's plan, copy a task, copy a staff member.
- Cloud: run `supabase/14_v614_performance_tracker.sql`.

## Learner Records (new, sidebar)
- One record and one permanent ID per learner, Early Class to SSS 3.
- Teachers take daily attendance. Weekly returns, monthly checks, termly roll call, yearly household update, 6 and 12 month leaver calls.
- **Scores:** CA1 to CA4 (10 each) and Exam (60), for mid-term and end of term. Only the **Head teacher** and the **Education and Innovation Manager** enter scores. Teachers get an Excel **template**; the Head teacher or Education Manager **uploads** the filled file.
- Grades, academic level, class position, comparison with the previous class or term.
- 30-day tracing, unaccounted-for list, annual check.
- Data dictionary, data-handling procedures, audit log.
- **Access is given only by the Super Admin** (Setup > Access): Teacher, Head teacher, Education and Innovation Manager, Records administrator, View only. HR and ED need a grant unless they are Super Admin.
- **Sample data:** Setup > Sample data loads 100 learners in 10 classes. Edit or delete them like real records.
- Cloud: run `supabase/13_v614_learner_records.sql`.

## Printing
Company-format prints ask **Print setup**: office printer (logo clear of the edge) or PDF/borderless (exact layout). Change it under Requisitions > Print setting.

## Wording
Help text, messages and notes across the portal are shorter.

## Build
`tools/build.ps1` rebuilds the Learner Records and Daily Tracker modules from `tools/learners` and `tools/perf`.
