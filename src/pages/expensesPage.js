/**
 * Expenses page — the "All Expenses" vertical list.
 *
 * Replaces legacy script.js loadVerticalExpenses (lines 411-513) and
 * setupExpenseDateRangePicker (lines 540-604). Behavior preserved:
 * all my-expenses fetched once, filtered client-side by date range
 * (last 30 days by default) and group name, rendered 10 per page with
 * a pager; double-clicking a card opens the expense-details popup.
 *
 * Deliberate upgrades over legacy:
 * - data is fetched once and cached (legacy re-fetched on every nav
 *   visit, date change and page change); refreshExpensesPage() forces
 *   a re-fetch after creating an expense.
 * - the group filter is a <select> populated from the user's groups
 *   (legacy read a #groupFilter element that never existed in the
 *   HTML, so group filtering only worked via the suggestion input).
 * - card fields are escaped before innerHTML (legacy injected raw).
 * - the date-range presets no longer disable Sundays/holidays
 *   (isInvalidDate); that quirk is dropped here and on home in
 *   Phase 3.5 — revisit only if wanted.
 */

/* global moment, $ */

import { currentUsername } from '../core/auth.js';
import { escapeHtml, setupSuggestionInput } from '../core/dom.js';
import { onSectionShow } from '../core/nav.js';
import { notify } from '../core/notify.js';
import {
  fetchMyExpenses,
  mapExpensesToFormat,
  filterExpenses,
  paginateExpenses,
} from '../services/expenseService.js';
import { fetchMyGroups } from '../services/groupService.js';
import { renderPagination } from '../components/pagination.js';
import { showExpenseDetails } from '../components/expenseDetails.js';

const ITEMS_PER_PAGE = 10; // legacy vertical-list page size
const el = (id) => document.getElementById(id);

let allExpenses = [];
let groupNames = []; // names only — drives the filter suggestion + select
let currentPage = 1;
let startDate = moment().subtract(29, 'days');
let endDate = moment();
let loaded = false;
let loadingPromise = null;
let pickerReady = false;
let initialized = false;

function currentGroupFilter() {
  const value = el('expenseGroupSelect')?.value || '';
  return value && value !== 'All Groups' ? value : null;
}

function filteredExpenses() {
  return filterExpenses(allExpenses, startDate, endDate, currentGroupFilter());
}

function renderExpenses() {
  const grid = el('vertical-expenses');
  const pager = el('expensePagination');
  if (!grid) return;

  const { items, currentPage: page, totalPages } = paginateExpenses(
    filteredExpenses(),
    currentPage,
    ITEMS_PER_PAGE
  );
  currentPage = page;

  if (items.length === 0) {
    grid.innerHTML =
      '<div class="col-12 text-center text-muted">No expenses found for selected filters.</div>';
  } else {
    grid.innerHTML = items
      .map(
        (exp) => `
        <div class="col-12">
          <div class="expense-list-card p-4 mb-4 shadow-sm border rounded bg-light"
               tabindex="0" role="button"
               aria-label="Expense: ${escapeHtml(exp.description || exp.title || 'Untitled')}. Activate for details."
               title="Double-click for details">
            <div class="d-flex justify-content-between align-items-start mb-3">
              <h5 class="mb-0 text-primary">₹${escapeHtml(exp.amount)}</h5>
              <div class="text-muted small fw-medium">${escapeHtml(
                exp.date ? moment(exp.date).format('DD MMM YYYY') : 'N/A'
              )}</div>
            </div>
            <div class="flex-grow-1 text-muted et-expense-desc">
              ${escapeHtml(exp.description || exp.title)}
            </div>
            <div class="d-flex flex-wrap justify-content-between align-items-start gap-3">
              <div class="d-flex flex-column small fw-medium text-dark et-expense-meta">
                <div><strong>Paid by:</strong> ${escapeHtml(exp.paidBy || exp.payer || 'N/A')}</div>
                <div><strong>Your Share:</strong> ₹${escapeHtml(exp.share ?? 'N/A')}</div>
                <div><strong>Group:</strong> ${escapeHtml(exp.groupName || exp.group || 'N/A')}</div>
              </div>
            </div>
          </div>
        </div>`
      )
      .join('');

    // Double-click opens details (legacy ondblclick inline handler);
    // attach to the mapped expense objects, not serialized JSON.
    // Keyboard: Enter/Space on the focused card does the same (Phase 4 a11y).
    [...grid.querySelectorAll('.expense-list-card')].forEach((card, i) => {
      card.addEventListener('dblclick', () => showExpenseDetails(items[i]));
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          showExpenseDetails(items[i]);
        }
      });
    });
  }

  renderPagination(pager, totalPages, page, (target) => {
    currentPage = target;
    renderExpenses();
  });
}

async function loadExpenses() {
  if (loadingPromise) return loadingPromise;
  loadingPromise = (async () => {
    try {
      const response = await fetchMyExpenses();
      allExpenses = mapExpensesToFormat(response, currentUsername());
      loaded = true;
      renderExpenses();
    } catch (err) {
      notify.error('Failed to load expenses', err.message || 'Please try again');
      console.error('Expenses page load error:', err);
    } finally {
      loadingPromise = null;
    }
  })();
  return loadingPromise;
}

/** Force a fresh fetch (e.g. after creating an expense). */
export function refreshExpensesPage() {
  loaded = false;
  return loadExpenses();
}

function setupGroupFilter() {
  const input = el('groupFilterInput');
  const box = el('groupSuggestionBoxfilter');
  const select = el('expenseGroupSelect');
  let debounceTimer = null;

  const applyGroup = (name) => {
    if (select) select.value = name || 'All Groups';
    if (input) input.value = name || '';
    currentPage = 1;
    renderExpenses();
  };

  // Suggestion dropdown over the same group names as the select.
  setupSuggestionInput({
    input,
    box,
    getItems: () => groupNames.map((name) => ({ name })),
    onSelect: (item) => applyGroup(item.name),
  });

  select?.addEventListener('change', () => {
    const value = select.value;
    if (input) input.value = value && value !== 'All Groups' ? value : '';
    currentPage = 1;
    renderExpenses();
  });

  input?.addEventListener('input', () => {
    // Free-typed name (no suggestion pick): filter once typing settles.
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      const name = input.value.trim();
      if (select) select.value = groupNames.includes(name) ? name : 'All Groups';
      currentPage = 1;
      renderExpenses();
    }, 300);
  });

  input?.addEventListener('change', () => {
    // Clearing the input clears the group filter.
    if (!input.value.trim()) applyGroup(null);
  });
}

async function loadGroupFilterOptions() {
  try {
    const groups = await fetchMyGroups();
    groupNames = groups.map((g) => g.name).filter(Boolean);
  } catch (err) {
    console.warn('Could not load groups for the expense filter:', err);
    groupNames = [];
  }

  const select = el('expenseGroupSelect');
  if (select) {
    const previous = select.value;
    select.innerHTML = '';
    ['All Groups', ...groupNames].forEach((name) => {
      const option = document.createElement('option');
      option.value = name;
      option.textContent = name;
      select.appendChild(option);
    });
    select.value = groupNames.includes(previous) ? previous : 'All Groups';
  }
}

function setupDatePicker() {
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

  $('#expenseDateFilter').daterangepicker(
    {
      startDate: startDate.clone(),
      endDate: endDate.clone(),
      alwaysShowCalendars: true,
      ranges,
      showCustomRangeLabel: true,
      linkedCalendars: true,
      autoApply: true,
      locale: { format: 'DD/MM/YYYY' },
    },
    (start, end) => {
      startDate = start;
      endDate = end;
      $('#expenseDateFilter').val(
        `${start.format('DD/MM/YYYY')} - ${end.format('DD/MM/YYYY')}`
      );
      currentPage = 1;
      renderExpenses();
    }
  );

  $('#expenseDateFilter').val(
    `${startDate.format('DD/MM/YYYY')} - ${endDate.format('DD/MM/YYYY')}`
  );
}

/**
 * Initialize the expenses page. Idempotent — call once from main.js.
 * Data loads lazily the first time the section is shown (and on every
 * later show, from cache, unless refreshExpensesPage() was called).
 */
export function initExpensesPage() {
  if (initialized) return;
  initialized = true;

  setupDatePicker();
  setupGroupFilter();
  loadGroupFilterOptions();

  onSectionShow('expenses', () => {
    if (!loaded) loadExpenses();
    else renderExpenses();
  });
}
