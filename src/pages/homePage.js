/**
 * Home page initialization — handles:
 * 1. Fetch and display user's recent expenses with totals
 * 2. Set up date range picker
 * 3. Update greeting with current user
 *
 * Replaces duplicated code from expense.js and script.js
 */

/* global moment, $ */

import { currentUsername } from '../core/auth.js';
import { notify } from '../core/notify.js';
import {
  mapExpensesToFormat,
  fetchMyExpenses,
  calcTotals,
  filterExpenses,
  paginateExpenses,
} from '../services/expenseService.js';

let allExpenses = [];
let currentStartDate = moment().subtract(29, 'days');
let currentEndDate = moment();

/**
 * Render expense cards for the home page grid (3×3)
 */
function renderHomeExpenses() {
  const filtered = filterExpenses(allExpenses, currentStartDate, currentEndDate, null);
  const { items } = paginateExpenses(filtered, 1, 9);

  if (items.length === 0) {
    $('#expenses-container').html(
      '<div class="col-12 text-center text-muted">No expenses found for selected dates.</div>'
    );
    return;
  }

  const html = items
    .map(
      exp => `
    <div class="col-md-4 mb-4">
      <div class="rounded-4 recent-expense-card border-0 shadow-sm p-4 h-100" style="background: #f9f9f9; transition: all 0.3s ease;">
        <div class="d-flex justify-content-between align-items-start mb-2">
          <h5 class="fw-bold mb-1">₹${exp.amount}</h5>
          <small class="text-muted">${moment(exp.date).format('DD MMM YYYY')}</small>
        </div>
        <div>${exp.description}</div>
        <p class="text-secondary mb-2">
          <strong>Paid by:</strong> ${exp.paidBy}<br>
          <strong>Your Share:</strong> ₹${exp.share}<br>
          <strong>Group:</strong> ${exp.groupName}
        </p>
        <div class="text-center mt-3">
          <button class="btn btn-outline-dark btn-sm view-details-btn" data-expense='${JSON.stringify(exp)}'>View Details</button>
        </div>
      </div>
    </div>
  `
    )
    .join('');

  $('#expenses-container').html(html);

  // Wire view details buttons
  $('.view-details-btn').off('click').on('click', function () {
    const exp = JSON.parse($(this).data('expense'));
    showExpenseDetails(exp);
  });
}

/**
 * Update the totals boxes (Total Expense, Total Payables, You Receive)
 */
function updateTotalBoxes() {
  const filtered = filterExpenses(allExpenses, currentStartDate, currentEndDate, null);
  const totals = calcTotals(filtered, currentUsername());

  $('#totalExpenseBox').text(`💸 Total Expense: ₹${totals.totalPaid}`);
  $('#totalshareBox').text(`💸 Total Lent: ₹${Number(totals.totalShare).toFixed(2)}`);
  $('#totalreceiveBox').text(`💰 You Receive: ₹${totals.totalReceive}`);
}

/**
 * Show expense details modal (uses SweetAlert from legacy code)
 */
function showExpenseDetails(expense) {
  const shareList =
    Array.isArray(expense.shares) && expense.shares.length > 0
      ? expense.shares
          .map(s => `<li>${s.member} owes ₹${Number(s.amount).toFixed(2)}</li>`)
          .join('')
      : '<li>No share details available</li>';

  window.Swal.fire({
    title: expense.title || expense.description || 'Expense Details',
    html: `
      <div class="text-start">
        <p><strong>Amount:</strong> ₹${Number(expense.amount).toFixed(2)}</p>
        <p><strong>Paid By:</strong> ${expense.paidBy || 'N/A'}</p>
        <p><strong>Group:</strong> ${expense.groupName || 'N/A'}</p>
        <p><strong>Date:</strong> ${moment(expense.date).isValid() ? moment(expense.date).format('DD MMM YYYY') : 'N/A'}</p>
        <p><strong>Shares:</strong></p>
        <ul>${shareList}</ul>
      </div>
    `,
    confirmButtonText: 'Close',
    width: 500,
    showCloseButton: true,
  });
}

/**
 * Set up the date range picker for filtering
 */
function setupDateRangePicker() {
  const start = moment().subtract(29, 'days');
  const end = moment();

  const ranges = {
    Today: [moment(), moment()],
    Yesterday: [moment().subtract(1, 'days'), moment().subtract(1, 'days')],
    'Last 7 Days': [moment().subtract(6, 'days'), moment()],
    'Last 30 Days': [moment().subtract(29, 'days'), moment()],
    'This Month': [moment().startOf('month'), moment().endOf('month')],
    'Last Month': [moment().subtract(1, 'month').startOf('month'), moment().subtract(1, 'month').endOf('month')],
    Lifetime: [moment('2024-01-01'), moment()],
  };

  $('#daterange').daterangepicker(
    {
      startDate: start,
      endDate: end,
      alwaysShowCalendars: true,
      ranges,
      showCustomRangeLabel: true,
      linkedCalendars: true,
      autoApply: true,
      locale: {
        format: 'DD/MM/YYYY',
      },
    },
    (startDate, endDate) => {
      currentStartDate = startDate;
      currentEndDate = endDate;
      $('#daterange').val(`${startDate.format('DD/MM/YYYY')} - ${endDate.format('DD/MM/YYYY')}`);
      updateTotalBoxes();
      renderHomeExpenses();
    }
  );

  $('#daterange').val(`${start.format('DD/MM/YYYY')} - ${end.format('DD/MM/YYYY')}`);
}

/**
 * Load home page data
 */
async function loadHomePage() {
  try {
    const response = await fetchMyExpenses();
    const user = currentUsername();

    allExpenses = mapExpensesToFormat(response, user);

    updateTotalBoxes();
    renderHomeExpenses();
  } catch (err) {
    notify.error('Failed to load expenses', err.message || 'Please try again');
    console.error('Home page load error:', err);
  }
}

/**
 * Initialize home page on module load
 */
export function initHomePage() {
  // Update greeting with current user
  const user = currentUsername();
  $('#userName').text(user);

  // Set up date picker
  setupDateRangePicker();

  // Load expenses
  loadHomePage();
}
