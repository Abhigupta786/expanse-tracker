/**
 * Expense service — consolidated from duplicated code in expense.js and script.js
 * Provides: fetch, map, format, pagination, filtering, totals calculation
 */

import { apiFetch } from '../core/http.js';

const EXPENSES_PER_PAGE = 9; // 3×3 card grid on home

/**
 * Map API expenses to a consistent format.
 * Handles both array and {data: {expenses}} responses.
 */
export function mapExpensesToFormat(apiExpenses, currentUser) {
  const expensesList = Array.isArray(apiExpenses)
    ? apiExpenses
    : apiExpenses?.data?.expenses || [];

  return expensesList.map(exp => ({
    id: exp.id,
    title: exp.title || exp.description || 'Untitled',
    description: exp.description || exp.title || 'Untitled',
    amount: Number(exp.amount || 0),
    paidBy: exp.paidBy || 'N/A',
    payer: exp.paidBy || 'N/A',
    share: exp.shares?.find(s => s.member === currentUser)?.amount || 0,
    shares: Array.isArray(exp.shares) ? exp.shares : [],
    date: exp.date && !isNaN(new Date(exp.date).getTime())
      ? new Date(exp.date).toISOString().split('T')[0]
      : '',
    groupName: exp.groupName || 'N/A',
    group: exp.groupName || 'N/A',
  }));
}

/**
 * Fetch user's expenses from API
 */
export async function fetchMyExpenses() {
  try {
    const data = await apiFetch('/api/v1/expenses/my-expenses', { auth: true });
    return data;
  } catch (err) {
    console.error('Failed to fetch expenses:', err.message);
    throw err;
  }
}

/**
 * Calculate totals (paid, payables, receivables) for a list of expenses
 */
export function calcTotals(expenses, currentUser) {
  let totalPaid = 0;
  let totalShare = 0;
  let totalReceive = 0;

  expenses.forEach(e => {
    if (e.paidBy === currentUser) {
      totalPaid += e.amount;
      e.shares.forEach(s => {
        if (s.member !== currentUser) totalReceive += Number(s.amount);
      });
    } else {
      e.shares.forEach(s => {
        if (s.member === currentUser) totalShare += Number(s.amount);
      });
    }
  });

  return { totalPaid, totalShare, totalReceive };
}

/**
 * Filter expenses by date range and group
 */
export function filterExpenses(expenses, startDate, endDate, groupName) {
  return expenses.filter(exp => {
    const expDate = window.moment ? window.moment(exp.date, 'YYYY-MM-DD') : new Date(exp.date);

    const matchesDate = !startDate || !endDate
      ? true
      : (window.moment
        ? expDate.isSameOrAfter(startDate) && expDate.isSameOrBefore(endDate)
        : expDate >= startDate && expDate <= endDate);

    const matchesGroup = !groupName || groupName === exp.groupName;

    return matchesDate && matchesGroup;
  });
}

/**
 * Paginate expenses array
 */
export function paginateExpenses(expenses, page = 1, perPage = EXPENSES_PER_PAGE) {
  const totalPages = Math.max(1, Math.ceil(expenses.length / perPage));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * perPage;
  const slice = expenses.slice(startIdx, startIdx + perPage);

  return {
    items: slice,
    currentPage: safePage,
    totalPages,
    totalItems: expenses.length,
  };
}
