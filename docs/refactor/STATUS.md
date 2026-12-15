# UI Modularization — Status & Resume Guide

Last updated: 2026-12-15 · Branch: `refactor/modular-ui` · HEAD: `11c4227` (pushed)

## Decision

Option 1: **Vite + Vanilla JS (ES modules) + Bootstrap**. Not React — the app is
3 pages (Home / Groups / Expenses); the problems were duplication/globals/dead
code/no tooling, not framework. React/TS can be revisited later on the modular
codebase. See `BASELINE.md` for the behavior checklist to re-verify each phase.

## Done

| Phase | Commit | What |
|---|---|---|
| 0+1 | `97fefad` | BASELINE.md checklist; deleted dead `enhanced-frontend.js` + `frontend-config.js` (1,388 lines, never loaded); removed 2× `debugger;` |
| 2 | `e549542` | Vite scaffold + `src/config.js` + `src/core/{storage,auth,http,notify,dom}.js` + `src/main.js` (`window.__ET__`). Lint clean, build OK |
| 3.1 | `d3c75a1` | Auth modal: `src/pages/authPage.js` + wired `initAuthPage()` in main.js. Checks token, shows login modal, handles auth flow |
| 3.2 | `7747fdb` | Home dashboard: `src/services/expenseService.js` (consolidates 5 duplicated functions) + `src/pages/homePage.js`. Deduped `mapExpensesToFormat`, `fetchMyExpenses`, `calcTotals`, `filterExpenses`, `paginateExpenses` |
| 3.3 | `c8aef7d` | Groups page (see below) |
| 3.4 | `11c4227` | Expense modal: `src/components/expenseModal.js` + `createExpense`/`buildShares`/`validateCustomSplit` in expenseService + `searchGroupsByName` in groupService. Replaces `expense-enhancement.js` (tag removed). Split Equally/Custom Amounts/Custom Percentages | Groups page: `src/services/groupService.js` + `src/pages/groupsPage.js` replacing 1,078-line `group.js` + `group-enhancement.js` (script tags removed). Cards, create/join, invitations, details/member management. Also committed previously-untracked `authModal.js`/`authService.js` |

Legacy classic scripts still loaded: `api.js`, `expense.js`, `script.js` (tags removed for `group.js`, `group-enhancement.js`, `expense-enhancement.js`; files kept on disk as reference). Vite warnings about unbundled legacy scripts are expected.

## Next: Phase 3.5 — expenses page + section navigation (final feature migration)

1. Expenses page → `src/pages/expensesPage.js`: migrate vertical list (`script.js` lines 411-540) + date/group filters using expenseService + groupService
2. Migrate nav `showSection` (`script.js` lines 804-896) into a small `src/core/nav.js` (or page init) — toggles #home/#group/#expense-section, persists `activeSection`, loads preferred section; lazy-refresh groups/expenses on show
3. Fold floating + Expense button opener (legacy `api.js:231`) into expenseModal init
4. Then delete legacy files from disk: `group.js`, `group-enhancement.js`, `expense-enhancement.js`, `expense.js`, then `api.js`/`script.js` remnants; remove their script tags

Then: Phase 4 CSS tokens/a11y · Phase 5 dayjs+Flatpickr replacing
moment+jQuery+daterangepicker · Phase 6 Vitest + Playwright smoke + CI/Pages.

## Run locally

```powershell
# API (sibling folder, needs .env with MONGODB_URI + CORS_ORIGINS incl. localhost:5173/5500)
cd ..\ExpenseTrackerAPI2.0; .\.venv\Scripts\python.exe app.py   # :5000, health /api/v1/auth/health

# UI
cd .; npm install; npm run dev                                  # http://localhost:5173/
npm run lint; npm run build
```

Notes:
- Dev servers do not survive reboot — restart both. Kill stale `app.py` python
  processes if CORS looks stuck (Flask reloader orphans).
- `VITE_API_BASE_URL` in `.env` overrides the default (localhost→:5000 else Render).
- Test login: ask user for credentials (not stored in repo). Baseline data:
  expense ₹670, totals 670 / 0.00 / 630, 6 groups.
- Untracked junk to ignore/delete: `bash.exe.stackdump`, `vite-dev.*.log`.
