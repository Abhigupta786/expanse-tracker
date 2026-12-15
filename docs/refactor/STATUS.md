# UI Modularization — Status & Resume Guide

Last updated: 2026-12-16 · Branch: `refactor/modular-ui` · HEAD: `989f536` (pushed)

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
| 3.5 | `70d6665` | Expenses page (`src/pages/expensesPage.js`) + modular nav (`src/core/nav.js`: section toggling, persisted `activeSection`, greeting/avatar/logout) + shared `pagination.js`/`expenseDetails.js`. Home pager wired, totals breakdown popups migrated, +Expense opener folded into expenseModal with in-place refresh. **All legacy scripts deleted** (api/expense/script/group + enhancements, −3,554 lines); lint clean, build OK |

Phase 3 (feature migration) is complete — the app is fully ES modules;
no legacy classic scripts remain.

| 4 | `989f536` | CSS tokens (`:root` `--et-*` in style.css), dead/duplicated rules dropped, inline `<style>` + all `style=` attributes → utility classes; a11y (role=button totals + keyboard handlers, focusable expense cards, aria-live regions, focus-visible, reduced-motion); Bootstrap/Icons/SweetAlert2 bundled from npm (bootstrap-icons added). Moment/jQuery/daterangepicker still CDN. Lint clean, build OK |

## Next: Phase 5 — dayjs + Flatpickr

Replace moment + jQuery + daterangepicker (CDN globals, the last ones)
with dayjs + Flatpickr via npm: date-range presets (Today … Lifetime),
`DD/MM/YYYY` formatting; removes `/* global moment, $ */` from
homePage/expensesPage/expenseService.

Then: Phase 6 Vitest + Playwright smoke + CI/Pages.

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
