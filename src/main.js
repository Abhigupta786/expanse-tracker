// Module entry point (migrated in Phase 3.5 — legacy classic scripts
// api.js / expense.js / script.js are no longer loaded).
//
// Phase 4: Bootstrap CSS/JS + Bootstrap Icons load from npm here
// (replacing the CDN tags). The bundle sets window.bootstrap, which
// the modal/tooltip/collapse code uses via the /* global bootstrap */.
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap-icons/font/bootstrap-icons.css';
import 'bootstrap/dist/js/bootstrap.bundle.min.js';
//
// All feature pages are ES modules; initialization order matters:
// pages register their section-show hooks with nav before the saved
// section is shown, so the first visible page loads its data.
import { API_BASE_URL } from './config.js';
import { storage } from './core/storage.js';
import { isAuthenticated, isTokenExpired, currentUsername } from './core/auth.js';
import { apiFetch, ApiError } from './core/http.js';
import { notify } from './core/notify.js';
import { escapeHtml, setupSuggestionInput } from './core/dom.js';
import { initNav, showSection } from './core/nav.js';
import { showLoginModal, initAuthModal } from './components/authModal.js';
import { initExpenseModal } from './components/expenseModal.js';
import { initAuthPage } from './pages/authPage.js';
import { initHomePage } from './pages/homePage.js';
import { initGroupsPage } from './pages/groupsPage.js';
import { initExpensesPage } from './pages/expensesPage.js';

// Kept for debugging / future lazy-loaded modules during the migration.
window.__ET__ = {
  API_BASE_URL,
  storage,
  isAuthenticated,
  isTokenExpired,
  currentUsername,
  apiFetch,
  ApiError,
  notify,
  escapeHtml,
  setupSuggestionInput,
  showLoginModal,
  initAuthModal,
  initNav,
  showSection,
};

console.info('[ExpenseTracker] modules loaded. API:', API_BASE_URL);

// Feature pages first (they register nav hooks), then navigation.
initAuthPage();
initHomePage();
initGroupsPage();
initExpensesPage();
initExpenseModal();
initNav();

// Restore the section the user left on (default: home).
showSection(storage.getActiveSection() || 'home');
