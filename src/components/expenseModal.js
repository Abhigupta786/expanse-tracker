/**
 * Expense modal enhancement — replaces legacy expense-enhancement.js.
 *
 * The static HTML in index.html (#addExpenseModal) only has amount,
 * description and group fields. This component injects the split-method
 * UI (Split Equally / Custom Amounts / Custom Percentages) after the
 * group field — with the same element ids the legacy code created
 * (#splitMethod, #memberAmountsContainer, #memberAmountsFields) — and
 * owns the form submit.
 *
 * Members for a custom split are resolved from the typed group name
 * via GET /api/v1/groups/search (groupService.searchGroupsByName).
 * For the equal split the typed group name is sent as-is and the
 * backend validates membership, matching legacy behavior. The
 * group-suggestion dropdown that legacy group.js populated for this
 * input was part of its un-migrated add-expense duplicate; free-text
 * entry (the enhancement's own fallback) is the supported path here.
 *
 * The floating "+ Expense" button opener (legacy api.js:231) lives
 * here too, as of Phase 3.5; after a successful create the home and
 * expenses pages refresh in place instead of reloading the page.
 */

/* global bootstrap */

import { currentUsername } from '../core/auth.js';
import { notify } from '../core/notify.js';
import { createExpense, buildShares, validateCustomSplit } from '../services/expenseService.js';
import { searchGroupsByName } from '../services/groupService.js';
import { refreshHomePage } from '../pages/homePage.js';
import { refreshExpensesPage } from '../pages/expensesPage.js';

const el = (id) => document.getElementById(id);

let splitMethod = 'equal'; // 'equal' | 'amount' | 'percentage'
let memberAmounts = {}; // { memberName: number }
let groupMembers = []; // members of the currently resolved group
let initialized = false;
let searchTimer = null;
let searchSeq = 0; // guards against out-of-order async responses

function hideMemberAmounts(container) {
  if (container) container.style.display = 'none';
}

function renderMemberAmountFields() {
  const container = el('memberAmountsContainer');
  const fields = el('memberAmountsFields');
  if (!container || !fields) return;

  fields.innerHTML = '';
  if (splitMethod === 'equal') {
    hideMemberAmounts(container);
    return;
  }
  container.style.display = 'block';

  if (groupMembers.length === 0) {
    fields.innerHTML =
      '<div class="text-muted small">Select/type a group above to load members for split</div>';
    return;
  }

  const isAmount = splitMethod === 'amount';
  groupMembers.forEach((member) => {
    const row = document.createElement('div');
    row.className = 'input-group mb-2';

    const label = document.createElement('span');
    label.className = 'input-group-text';
    label.textContent = member;

    const input = document.createElement('input');
    input.type = 'number';
    input.className = 'form-control';
    input.placeholder = isAmount ? 'Amount (₹)' : 'Percentage (%)';
    input.min = '0';
    input.step = isAmount ? '0.01' : '0.1';
    input.value = memberAmounts[member] ?? '';
    input.addEventListener('change', () => {
      const value = parseFloat(input.value);
      if (!Number.isNaN(value)) memberAmounts[member] = value;
      else delete memberAmounts[member];
    });

    row.append(label, input);
    fields.appendChild(row);
  });
}

/**
 * Resolve group members for the typed group name (debounced by caller).
 * Only needed for custom splits, but resolving eagerly keeps the
 * member fields ready when the user switches split method.
 */
async function resolveMembersForGroup(groupName) {
  const seq = ++searchSeq;
  if (!groupName) {
    groupMembers = [];
    renderMemberAmountFields();
    return;
  }
  try {
    const groups = await searchGroupsByName(groupName);
    if (seq !== searchSeq) return; // stale response
    const exact = groups.find((g) => g.name === groupName);
    const first = exact || groups[0];
    groupMembers = first?.members || [];
  } catch (err) {
    if (seq !== searchSeq) return;
    console.warn('Could not fetch group members:', err);
    groupMembers = [];
  }
  renderMemberAmountFields();
}

/** Inject split-method UI after the group field (idempotent). */
function injectSplitControls() {
  const modalBody = el('addExpenseModal')?.querySelector('.modal-body');
  if (!modalBody || el('splitMethod')) return;

  const groupLabel = modalBody.querySelector('label[for="expenseGroupInput"]');
  const groupFieldContainer = groupLabel?.parentElement;
  if (!groupFieldContainer?.parentNode) return;

  const splitContainer = document.createElement('div');
  splitContainer.className = 'mb-3';
  splitContainer.innerHTML = `
    <label for="splitMethod" class="form-label">Split Method</label>
    <select class="form-select" id="splitMethod">
      <option value="equal">Split Equally</option>
      <option value="amount">Custom Amounts</option>
      <option value="percentage">Custom Percentages</option>
    </select>
    <small class="text-muted">Choose how to split the expense among group members</small>`;

  const memberAmountsContainer = document.createElement('div');
  memberAmountsContainer.id = 'memberAmountsContainer';
  memberAmountsContainer.className = 'mb-3';
  memberAmountsContainer.style.display = 'none';
  memberAmountsContainer.innerHTML = `
    <label class="form-label">Member Amounts</label>
    <div id="memberAmountsFields"></div>
    <small class="text-muted">Enter amounts for each member</small>`;

  groupFieldContainer.insertAdjacentElement('afterend', splitContainer);
  splitContainer.after(memberAmountsContainer);

  el('splitMethod')?.addEventListener('change', (e) => {
    splitMethod = e.target.value;
    const groupName = el('expenseGroupInput')?.value.trim() || '';
    if (groupName && groupMembers.length === 0 && splitMethod !== 'equal') {
      resolveMembersForGroup(groupName);
    } else {
      renderMemberAmountFields();
    }
  });
}

function resetExpenseModal() {
  el('addExpenseForm')?.reset();
  splitMethod = 'equal';
  memberAmounts = {};
  groupMembers = [];
  const select = el('splitMethod');
  if (select) select.value = 'equal';
  const box = el('groupSuggestionBox');
  if (box) {
    box.innerHTML = '';
    box.style.display = 'none';
  }
  hideMemberAmounts(el('memberAmountsContainer'));
}

async function handleSubmit(event) {
  event.preventDefault();

  const title = el('expenseTitle')?.value.trim() || '';
  const amountStr = el('expenseAmount')?.value || '';
  const amount = parseFloat(amountStr);
  const groupName = el('expenseGroupInput')?.value.trim() || '';

  if (!title || !amountStr || !groupName) {
    notify.error('Error', 'Please fill in all required fields.');
    return;
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    notify.error('Error', 'Amount must be greater than zero.');
    return;
  }

  const splitError = validateCustomSplit(splitMethod, groupMembers, memberAmounts, amount);
  if (splitError) {
    notify.error('Error', splitError);
    return;
  }

  const paidBy = currentUsername();
  if (!paidBy || paidBy === 'User') {
    // currentUsername() falls back to 'User' only without a session;
    // the auth page blocks rendering in that case, so this is a guard.
    notify.error('Error', 'Unable to identify the logged-in user.');
    return;
  }

  const shares = buildShares(splitMethod, groupMembers, memberAmounts, amount);
  const loading = notify.loading('Creating expense...');

  try {
    const result = await createExpense({ title, amount, groupName, paidBy, shares });
    loading.close();
    bootstrap.Modal.getInstance(el('addExpenseModal'))?.hide();
    notify.success('Success', result?.message || 'Expense added successfully!');
    // Refresh the lists in place (legacy used location.reload()).
    refreshHomePage();
    refreshExpensesPage();
  } catch (err) {
    loading.close();
    notify.error('Error', err.message || 'Could not add expense.');
  }
}

/**
 * Enhance the add-expense modal and wire the floating "+ Expense"
 * button that opens it (was legacy api.js:231). Idempotent — safe to
 * call once from main.js.
 */
export function initExpenseModal() {
  if (initialized) return;
  const modalEl = el('addExpenseModal');
  const form = el('addExpenseForm');
  if (!modalEl || !form) return;
  initialized = true;

  injectSplitControls();

  const groupInput = el('expenseGroupInput');
  groupInput?.addEventListener('input', () => {
    clearTimeout(searchTimer);
    const groupName = groupInput.value.trim();
    searchTimer = setTimeout(() => resolveMembersForGroup(groupName), 400);
  });

  modalEl.addEventListener('show.bs.modal', () => {
    const groupName = groupInput?.value.trim() || '';
    if (groupName) resolveMembersForGroup(groupName);
  });
  modalEl.addEventListener('hidden.bs.modal', resetExpenseModal);

  form.addEventListener('submit', handleSubmit);

  // Floating "+ Expense" button (folded in from legacy api.js, Phase 3.5).
  el('addExpenseBtn')?.addEventListener('click', () => {
    bootstrap.Modal.getOrCreateInstance(modalEl).show();
  });
}
