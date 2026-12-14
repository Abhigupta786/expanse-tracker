# UI Refactor Baseline — Behavior Checklist (Phase 0)

Captured 2026-12-14 on branch `refactor/modular-ui`, before any modularization.
Local test account: **Abhay** (login verified). Data: 1 expense (₹670, "pta nhi",
Pehla Group, paid by Abhay), 6 groups.

Every phase of the refactor must re-verify this checklist in Chrome
(local API on :5000, UI served on :5500) before committing.

## Auth

- [ ] Cold load with no/expired token → Login modal blocks the app (static backdrop, no close)
- [ ] Login (username + password) → token + username stored, page reloads to dashboard
- [ ] "Sign up here" → Signup modal; "Login here" → back to Login modal
- [ ] Signup (name + email + password) → authenticated session
- [ ] Logout (avatar dropdown) → token cleared, login modal shown
- [ ] Console: no CORS errors, no "Failed to fetch" on login

## Home dashboard

- [ ] Greeting shows time-based salutation + username ("Good Evening, Abhay!")
- [ ] Avatar shows user initials; tooltip shows full name
- [ ] Date range defaults to last 30 days; picker presets work (Today … Lifetime); Sundays + holidays disabled
- [ ] Total Expense box = sum of amounts where paidBy = current user (₹670)
- [ ] Total Payables box = my shares in expenses paid by others (₹0.00)
- [ ] You Receive box = others' shares in expenses I paid (₹630)
- [ ] Clicking You Receive → popup "Total You Receive: ₹630" with per-member breakdown
- [ ] Clicking Total Payables → popup with breakdown, or "No payables in this date range"
- [ ] Recent Expenses cards render (amount, date, title, paid by, group) with pager (9/page)
- [ ] View Details → popup with amount, paid by, group, date, per-member shares
- [ ] Changing date range recomputes totals + cards

## Groups

- [ ] Groups nav loads group cards (name, members, View Details) + invitation badge count
- [ ] Create Group: name + member autocomplete (add/remove pills) → group created, appears in list
- [ ] Join Group: search group by name → request sent
- [ ] My Invitations: list pending invitations, accept/reject works
- [ ] Group Details: member pills, add-member (owner only), save
- [ ] Invitation badge clears after responding

## Expenses

- [ ] Expenses section: date filter + group filter; cards show "Your Share"
- [ ] Vertical list pagination (10/page)
- [ ] Add Expense (floating button): amount, description, group autocomplete
- [ ] Split Method selector injected (Split Equally / Custom Amounts / Custom Percentages);
      custom inputs validate (amounts sum to total / percentages sum to 100)
- [ ] Submitting creates expense; home totals + lists update after reload

## Known pre-existing issues (fix during uplift, don't regress)

- Console: 404 on load (missing favicon)
- Console warnings: aria-hidden on focused modal elements (loadingModal, addExpenseModal)
- `debugger;` statements in script.js / expense.js (removed in Phase 1)

## Reference screenshots

Taken at baseline (scratchpad, ephemeral):
`baseline-home.png`, `baseline-groups.png`
