/**
 * Home page — greeting name, totals boxes and the recent-expenses
 * card grid (3×3 with pager).
 *
 * Replaces the home half of legacy script.js (lines 142-402) and the
 * duplicate in legacy expense.js. The shared data work lives in
 * expenseService; the pager and details popup are shared components.
 *
 * Phase 3.5 additions over the Phase 3.2 version:
 * - the pager is actually wired (#expensesPager was rendered by
 *   nobody; legacy script.js paged 9/page)
 * - clicking Total Payables / You Receive shows the per-person
 *   breakdown popup (legacy script.js lines 617-678; BASELINE items)
 * - card fields are escaped (legacy injected raw titles/group names)
 * - refreshHomePage() lets the expense modal refresh data in place
 *   instead of location.reload()
 * - the date presets no longer disable Sundays/holidays (legacy
 *   isInvalidDate) — dropped in Phase 3.5, revisit only if wanted
 *
 * The time-based greeting text and avatar live in core/nav.js.
 */

/* global moment, $ */

import { currentUsername } from '../core/auth.js';
import { escapeHtml } from '../core/dom.js';
import { onSectionShow } from '../core/nav.js';
import { notify } from '../core/notify.js';
import {
  mapExpensesToFormat,
  fetchMyExpenses,
  filterExpenses,
  paginateExpenses,
  calcTotals,
} from '../services/expenseService.js';
import { renderPagination } from '../components/pagination.js';
import { showExpenseDetails } from '../components/expenseDetails.js';

const EXPENSES_PER_PAGE = 9; // 3×3 card grid (legacy)
const el = (id) => document.getElementById(id);

let allExpenses = [];
let currentStartDate = moment().subtract(29, 'days');
let currentEndDate = moment();
let currentPage = 1;
let loaded = false;
let loadingPromise = null;
let pickerReady = false;
let breakdownsWired = false;
let initialized = false;

function filteredExpenses() {
  return filterExpenses(allExpenses, currentStartDate, currentEndDate, null);
}

function renderHomeExpenses() {
  const container = el('expenses-container');
  const pager = el('expensesPager');
  if (!container) return;

  const { items, currentPage: page, totalPages } = paginateExpenses(
    filteredExpenses(),
    currentPage,
    EXPENSES_PER_PAGE
  );
  currentPage = page;

  if (items.length === 0) {
    container.innerHTML =
      '<div class="col-12 text-center text-muted">No expenses found for selected dates.</div>';
  } else {
    container.innerHTML = items
      .map(
        (exp) => `
        <div class="col-md-4 mb-4">
          <div class="rounded-4 recent-expense-card border-0 shadow-sm p-4 h-100" tabindex="0">
            <div class="d-flex justify-content-between align-items-start mb-2">
              <h5 class="fw-bold mb-1">₹${escapeHtml(exp.amount)}</h5>
              <small class="text-muted">${escapeHtml(
                exp.date ? moment(exp.date).format('DD MMM YYYY') : 'N/A'
              )}</small>
            </div>
            <div>${escapeHtml(exp.description || exp.title)}</div>
            <p class="text-secondary mb-2">
              <strong>Paid by:</strong> ${escapeHtml(exp.paidBy || exp.payer || 'N/A')}<br>
              <strong>Your Share:</strong> ₹${escapeHtml(exp.share ?? 'N/A')}<br>
              <strong>Group:</strong> ${escapeHtml(exp.groupName || exp.group || 'N/A')}
            </p>
            <div class="text-center mt-3">
              <button class="btn btn-outline-dark btn-sm view-details-btn" type="button">View Details</button>
            </div>
          </div>
        </div>`
      )
      .join('');

    container.querySelectorAll('.view-details-btn').forEach((btn, i) => {
      btn.addEventListener('click', () => showExpenseDetails(items[i]));
    });
  }

  renderPagination(pager, totalPages, page, (target) => {
    currentPage = target;
    renderHomeExpenses();
  });
}

/** Per-person breakdown rows for the totals boxes (legacy lines 617-678). */
function buildBreakdown(kind) {
  const me = currentUsername();
  const rows = [];

  filteredExpenses().forEach((exp) => {
    exp.shares.forEach((share) => {
      if (kind === 'payables' && exp.paidBy !== me && share.member === me) {
        rows.push({ amount: Number(share.amount), other: exp.paidBy });
      }
      if (kind === 'receivables' && exp.paidBy === me && share.member !== me) {
        rows.push({ amount: Number(share.amount), other: share.member });
      }
    });
  });

  const total = rows.reduce((sum, r) => sum + r.amount, 0);
  const currency = (n) => `₹${n.toLocaleString('en-IN')}`;
  const details = rows.length
    ? rows.map((r) => `${currency(r.amount)} → ${escapeHtml(r.other)}`).join('<br>')
    : kind === 'payables'
      ? 'No payables in this date range.'
      : 'No receivables in this date range.';

  return {
    title:
      kind === 'payables'
        ? `Total Payables: ${currency(total)}`
        : `Total You Receive: ${currency(total)}`,
    html: `<strong>Breakdown:</strong><br>${details}`,
  };
}

function updateTotalBoxes(totals) {
  const expenseBox = el('totalExpenseBox');
  const shareBox = el('totalshareBox');
  const receiveBox = el('totalreceiveBox');
  if (expenseBox) expenseBox.textContent = `💸 Total Expense: ₹${totals.totalPaid}`;
  if (shareBox) {
    shareBox.textContent = `💸 Total Payables: ₹${Number(totals.totalShare).toFixed(2)}`;
  }
  if (receiveBox) receiveBox.textContent = `💰 You Receive: ₹${totals.totalReceive}`;
}

function refreshTotalsAndCards() {
  updateTotalBoxes(calcTotals(filteredExpenses(), currentUsername()));
  renderHomeExpenses();
}

function wireTotalsBreakdowns() {
  if (breakdownsWired) return;
  breakdownsWired = true;

  // Boxes are role="button" tabindex="0" in index.html (Phase 4 a11y):
  // Enter/Space must trigger the same breakdown popup as a click.
  const wire = (id, kind) => {
    const box = el(id);
    if (!box) return;
    const show = () => {
      const { title, html } = buildBreakdown(kind);
      notify.info(title, html);
    };
    box.addEventListener('click', show);
    box.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        show();
      }
    });
  };

  wire('totalshareBox', 'payables');
  wire('totalreceiveBox', 'receivables');
}

function setupDateRangePicker() {
  if (pickerReady || typeof $ === 'undefined' || !$.fn?.daterangepicker) return;
  pickerReady = true;

  const ranges = {
    Today: [moment(), moment()],
    Yesterday: [moment().subtract(1, 'days'), moment().subtract(1, 'days')],
    'Last 7 Days': [moment().subtract(6, 'days'), moment()],
    'Last 30 Days': [moment().subtract(29, 'days'), moment()],
    'This Month': [moment().startOf('month'), moment().endOf('month')],
    'Last Month': [
      moment().subtract(1, 'month').startOf('month'),
      moment().subtract(1, 'month').endOf('month'),
    ],
    Lifetime: [moment('2024-01-01'), moment()],
  };

  $('#daterange').daterangepicker(
    {
      startDate: currentStartDate.clone(),
      endDate: currentEndDate.clone(),
      alwaysShowCalendars: true,
      ranges,
      showCustomRangeLabel: true,
      linkedCalendars: true,
      autoApply: true,
      locale: { format: 'DD/MM/YYYY' },
    },
    (start, end) => {
      currentStartDate = start;
      currentEndDate = end;
      $('#daterange').val(`${start.format('DD/MM/YYYY')} - ${end.format('DD/MM/YYYY')}`);
      currentPage = 1;
      refreshTotalsAndCards();
    }
  );

  $('#daterange').val(
    `${currentStartDate.format('DD/MM/YYYY')} - ${currentEndDate.format('DD/MM/YYYY')}`
  );
}

async function loadHomePage() {
  if (loadingPromise) return loadingPromise;
  loadingPromise = (async () => {
    try {
      const response = await fetchMyExpenses();
      allExpenses = mapExpensesToFormat(response, currentUsername());
      loaded = true;
      refreshTotalsAndCards();
    } catch (err) {
      notify.error('Failed to load expenses', err.message || 'Please try again');
      console.error('Home page load error:', err);
    } finally {
      loadingPromise = null;
    }
  })();
  return loadingPromise;
}

/**
 * Force a fresh fetch (e.g. after creating an expense). Home re-renders
 * immediately even when hidden, so returning to it shows fresh data.
 */
export function refreshHomePage() {
  loaded = false;
  return loadHomePage();
}

/**
 * Initialize the home page. Idempotent — call once from main.js.
 * The greeting text/avatar itself is set by initNav (core/nav.js);
 * #userName is only a fallback for the static "Welcome, X!" markup.
 */
export function initHomePage() {
  if (initialized) return;
  initialized = true;

  const userNameEl = el('userName');
  if (userNameEl) userNameEl.textContent = currentUsername();

  setupDateRangePicker();
  wireTotalsBreakdowns();
  loadHomePage();

  onSectionShow('home', () => {
    if (!loaded) loadHomePage();
    else refreshTotalsAndCards();
  });
}
