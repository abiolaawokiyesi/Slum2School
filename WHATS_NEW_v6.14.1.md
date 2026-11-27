# v6.14.1 (26 November 2026): payroll fixes

- The staff and payroll tables no longer shake. Columns and staff order are fixed, and the screen redraws only when something changes.
- Account numbers, bank names and salaries typed on a device are no longer overwritten by the cloud refresh. Anything not yet uploaded is sent again later.
- The printed payroll shows the current account details. If staff or salaries changed after payroll was run, you choose: current register or saved run.
- "By department" prints on the company letterhead.
- The payroll CSV includes account number and bank.

Upload `index.html` and `sw.js` together. No new SQL for this release.

After updating, open Staff Register and check account numbers. Re-enter any that are missing or wrong.
