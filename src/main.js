// Phase 2 entry: loads the shared core modules so tooling (Vite/ESLint)
// covers them, and exposes them for the legacy scripts during migration.
// Feature modules (auth, home, groups, expenses) replace the legacy
// classic scripts one by one in Phase 3.
import { API_BASE_URL } from './config.js';
import { storage } from './core/storage.js';
import { isAuthenticated, isTokenExpired, currentUsername } from './core/auth.js';
import { apiFetch, ApiError } from './core/http.js';
import { notify } from './core/notify.js';
import { escapeHtml, setupSuggestionInput } from './core/dom.js';
import { showLoginModal, initAuthModal } from './components/authModal.js';
import { initAuthPage } from './pages/authPage.js';
import { initHomePage } from './pages/homePage.js';
import { initGroupsPage } from './pages/groupsPage.js';
import { initExpenseModal } from './components/expenseModal.js';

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
};

console.info('[ExpenseTracker] core modules loaded. API:', API_BASE_URL);

// Phase 3: Initialize feature pages
initAuthPage();
initHomePage();
initGroupsPage();
initExpenseModal();
