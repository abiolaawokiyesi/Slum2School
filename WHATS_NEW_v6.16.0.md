# v6.16.0 (16 December 2026)

Upload `index.html` and `sw.js` together, then hard-refresh. Run the two SQL files below if you want the new records to follow people across devices. No existing data is changed by this update.

## 1. The app no longer bounces you back after opening
There were two more causes besides the one fixed in v6.15:
- **A slow connection signed people out.** About a second after opening, the app checked for a cloud session. If the answer was late or the connection was weak, it sent the person to the sign-in screen (the "homepage"). It now renews the session quietly and, if it still cannot confirm it, shows a small note ("Signed in on this device only... Sign in again") and leaves you where you are. Your work is saved on the device meanwhile.
- **Anything could open the dashboard.** The dashboard now opens only when you ask for it (a tap, a click, a key) or when you sign in. Anything else that tries is ignored.
- **Updates and refreshes.** If the page is reloaded (an app update, a pull-to-refresh), you come back to the page you were on, not the dashboard.

## 2. Requisitions always print in the company format
- Every requisition prints as the company Memo, Requisition and vendor invoice, whichever template it was raised on and whenever it was saved. The old "Internal Memo" and "Payment Requisition Form" layouts can no longer be printed.
- Requisitions raised on the Standard or Scholar templates are converted when printed: the date, subject, items, amounts, payment details, requester and signatories are carried over. Team, department and "From" are filled from the person's record. The saved requisition itself is never changed.
- Scholar requisitions print one line per scholar (name, institution, course, bank and account) with the total.
- `tools/check_letterhead.ps1` now also fails if the old printer becomes reachable again.

## 3. 13th month salary for a department or all staff
- Payroll > 13th month salary > **Add 13th month** > **Who is it for?**: one member of staff, a department, or all staff.
- For a department or everyone you see the list with each person's months, gross and net, and can untick anyone. Staff employed by another company (outsourced) are left out unless you tick them in.
- People in two departments are included in both departments' lists but are only paid once.
- The year's list can be filtered by department, printed (grouped by department with sub-totals and a grand total) and exported. **Mark these as paid** marks the filtered list in one step.
- Cloud: run `supabase/15_v615_thirteenth_month.sql` again (it now stores the department).

## 4. Staff activity report (Staff Activity, in the menu for HR, the ED and admins)
- Each device records one small summary per person per day: first and last active, time active, sessions, the pages used and which device (for example "Windows · Chrome" or "Android · Chrome (installed app)"). Nothing typed, no screens, no document contents.
- Admins open **Staff Activity** and choose **Day, Week or Month**, a department, or search a name. For each person: devices used, active days, time on the portal, sessions, last active, clock-in days and hours, daily tracker tasks and score, and requisitions raised. The details button lists each day and the pages used.
- Print, CSV, and **Copy summary** (opens the phone's share sheet where available) send the report on.
- Each admin gets a notice when the report for yesterday, last week or last month is ready.
- Staff are told once on each device that their activity is reported to HR.
- Cloud: run `supabase/16_v615_staff_activity.sql`. Without it the report shows only the device it is opened on.

## Staff, salaries and data
Nothing in this release writes to staff records, salaries, payroll runs, attendance, requisitions, learner records or the daily tracker. The activity logger and the 13th month use their own keys and tables.
