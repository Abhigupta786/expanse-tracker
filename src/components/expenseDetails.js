/**
 * Expense-details popup (SweetAlert). Shared by the home cards
 * (View Details button) and the expenses page (double-click a card).
 *
 * Replaces the copies in legacy script.js, the inline <script> in
 * index.html, and homePage.js's private version. Member/group strings
 * are escaped before going into the popup HTML.
 */

/* global moment */

import { notify } from '../core/notify.js';
import { escapeHtml } from '../core/dom.js';

/** Show the details popup for one mapped expense (expenseService shape). */
export function showExpenseDetails(expense) {
  if (!expense) return;

  const date =
    expense.date && moment(expense.date).isValid()
      ? moment(expense.date).format('DD MMM YYYY')
      : 'N/A';

  const shareList =
    Array.isArray(expense.shares) && expense.shares.length > 0
      ? expense.shares
          .map(
            (s) =>
              `<li>${escapeHtml(s.member)} owes ₹${Number(s.amount).toFixed(2)}</li>`
          )
          .join('')
      : '<li>No share details available</li>';

  const html = `
    <div class="text-start">
      <p><strong>Amount:</strong> ₹${Number(expense.amount || 0).toFixed(2)}</p>
      <p><strong>Paid By:</strong> ${escapeHtml(expense.paidBy || expense.payer || 'N/A')}</p>
      <p><strong>Group:</strong> ${escapeHtml(expense.groupName || expense.group || 'N/A')}</p>
      <p><strong>Date:</strong> ${date}</p>
      <p><strong>Shares:</strong></p>
      <ul>${shareList}</ul>
    </div>`;

  notify.info(expense.title || expense.description || 'Expense Details', html);
}
