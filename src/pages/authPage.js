/**
 * Auth page initialization — handles:
 * 1. Check token validity on page load
 * 2. Show login modal if unauthenticated
 * 3. Wire auth modal event handlers
 *
 * Replaces the DOMContentLoaded block in legacy api.js (lines 78-229).
 */

import { showLoginModal, initAuthModal } from '../components/authModal.js';
import { storage } from '../core/storage.js';
import { isTokenExpired } from '../core/auth.js';

/**
 * Initialize the auth page — called once on module load.
 * Checks authentication state and shows login if needed.
 */
export function initAuthPage() {
  const token = storage.getToken();

  // If no valid token, show login modal
  if (!token || isTokenExpired(token)) {
    storage.clearSession();
    showLoginModal();
  }

  // Wire all auth modal event handlers
  initAuthModal();
}
