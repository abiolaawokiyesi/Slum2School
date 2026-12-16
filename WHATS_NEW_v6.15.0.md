# v6.15.0 (16 December 2026)

Upload `index.html` and `sw.js` together, then hard-refresh. No data is changed by this update.

## One letterhead, and the old one is gone
- The old background (the two children, portrait) has been removed from the app. There is now a single letterhead, `S2S_LH`, used by every printed document.
- Requisition (all templates), payslips, payroll, payroll by department, schedules and reports all print on it: new photo, logo top left, copyright line bottom left.
- Before, the standard requisition and payslip still used the old design, and the payroll print fell back to it if the company layout could not be built. Both paths now use the new letterhead, so it cannot come back through a fallback.
- The address and phone lines that were printed at the foot of the old pages are no longer added; the letterhead carries its own copyright line.
- The five old sample PDFs (`S2S_*_sample*.pdf`) have been removed from the package. They showed the old design.
- `tools/check_letterhead.ps1` fails if the old background or a second letterhead is ever added again. Run it before each release.

## 13th month salary (Payroll page, new card under the schedules)
- **Add 13th month** for one chosen member of staff: choose the year, the payroll month it is paid with, and whether it is based on gross or basic salary.
- Amount: one full month, pro-rata for the months worked in the year (worked out from their start date and last working day; you can change the months), or a custom amount.
- Deductions: PAYE only (default), the same deductions as monthly salary, or none.
- Each record has a payslip, can be edited, marked paid or removed, and the year can be printed as a schedule (letterhead) or exported as CSV.
- Monthly salaries, staff records and payroll runs are not changed. 13th month records are kept separately.
- Cloud: run `supabase/15_v615_thirteenth_month.sql` (a new table only) so records follow you across devices. Without it each device keeps its own.

## The app no longer jumps back to the dashboard, or shakes
Three causes were found and fixed:
1. The portal signs you in a second time a few seconds after it opens (when the cloud profile arrives), and again whenever your profile changes. Each sign-in ended by opening the dashboard, wherever you were. A second sign-in for the same person now keeps you on your page.
2. When a new version was deployed, every open tab reloaded itself at once. The new version is now applied when you leave the tab.
3. Any clock-in or requisition by anyone triggered a redraw of your screen, even while you were typing. Redraws now wait while you type or have a form open, and happen only when the data changed. The 45-second and tab-switch refreshes of the attendance screens do the same.

## Staff, salaries and data
- Nothing in this release writes to staff records, salaries, payroll runs, attendance, requisitions or learner records.
- The department and insurance fields added in v6.12 no longer write empty values into staff records that never had them.
