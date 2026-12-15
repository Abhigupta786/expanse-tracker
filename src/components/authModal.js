/* global bootstrap, location */
import { authService } from '../services/authService.js';
import { notify } from '../core/notify.js';

const MODAL_ID = 'loginModal';
const SIGNUP_MODAL_ID = 'signupModal';
const MODAL_BACKDROP = 'static';
const MODAL_KEYBOARD = false;

/**
 * Show the login modal (or create it if missing).
 */
export function showLoginModal() {
  let modalEl = document.getElementById(MODAL_ID);
  if (!modalEl) {
    const template = `
    <div class="modal fade" id="loginModal" tabindex="-1" aria-labelledby="loginModalLabel" aria-hidden="true" data-bs-backdrop="static" data-bs-keyboard="false">
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title" id="loginModalLabel">Login</h5>
          </div>
          <div class="modal-body">
            <form id="loginForm">
              <div class="mb-3">
                <label for="Username" class="form-label">User Name</label>
                <input type="text" class="form-control" id="Username" required aria-label="User Name">
              </div>
              <div class="mb-3">
                <label for="loginPassword" class="form-label">Password</label>
                <input type="password" class="form-control" id="loginPassword" required aria-label="Password">
              </div>
              <button type="submit" class="btn btn-primary w-100">Login</button>
            </form>
            <div class="mt-3 text-center">
              <span>Don't have an account? </span>
              <a href="#" id="showSignup">Sign up here</a>
            </div>
          </div>
        </div>
      </div>
    </div>`;
    modalEl = document.createElement('div');
    modalEl.innerHTML = template;
    document.body.appendChild(modalEl);
  }

  const modalInstance = bootstrap.Modal.getOrCreateInstance(modalEl, {
    backdrop: MODAL_BACKDROP,
    keyboard: MODAL_KEYBOARD,
  });
  modalInstance.show();
  return modalInstance;
}

/**
 * Show the signup modal.
 */
export function showSignupModal() {
  let modalEl = document.getElementById(SIGNUP_MODAL_ID);
  if (!modalEl) {
    const template = `
    <div class="modal fade" id="signupModal" tabindex="-1" aria-labelledby="signupModalLabel" aria-hidden="true" data-bs-backdrop="static" data-bs-keyboard="false">
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title" id="signupModalLabel">Sign Up</h5>
          </div>
          <div class="modal-body">
            <form id="signupForm">
              <div class="mb-3">
                <label for="signupName" class="form-label">User Name</label>
                <input type="text" class="form-control" id="signupName" required aria-label="User Name">
              </div>
              <div class="mb-3">
                <label for="signupEmail" class="form-label">Email address</label>
                <input type="email" class="form-control" id="signupEmail" required aria-label="Email address">
              </div>
              <div class="mb-3">
                <label for="signupPassword" class="form-label">Password</label>
                <input type="password" class="form-control" id="signupPassword" required aria-label="Password">
              </div>
              <button type="submit" class="btn btn-success w-100">Sign Up</button>
            </form>
            <div class="mt-3 text-center">
              <span>Already have an account? </span>
              <a href="#" id="showLogin">Login here</a>
            </div>
          </div>
        </div>
      </div>
    </div>`;
    modalEl = document.createElement('div');
    modalEl.innerHTML = template;
    document.body.appendChild(modalEl);
  }

  const modalInstance = bootstrap.Modal.getOrCreateInstance(modalEl, {
    backdrop: MODAL_BACKDROP,
    keyboard: MODAL_KEYBOARD,
  });
  modalInstance.show();
  return modalInstance;
}

/**
 * Wire the login/signup modal event handlers (idempotent).
 * Replaces the DOMContentLoaded block in api.js lines 127-229.
 */
export function initAuthModal() {
  // Switch to Signup Modal from login
  const showSignup = document.getElementById('showSignup');
  if (showSignup) {
    showSignup.addEventListener('click', function (e) {
      e.preventDefault();
      const loginModal = bootstrap.Modal.getInstance(document.getElementById(MODAL_ID));
      if (loginModal) loginModal.hide();
      showSignupModal();
    });
  }

  // Switch back to Login Modal from signup
  const showLogin = document.getElementById('showLogin');
  if (showLogin) {
    showLogin.addEventListener('click', function (e) {
      e.preventDefault();
      const signupModal = bootstrap.Modal.getInstance(document.getElementById(SIGNUP_MODAL_ID));
      if (signupModal) signupModal.hide();
      showLoginModal();
    });
  }

  // Handle Login Submission
  const loginForm = document.getElementById('loginForm');
  if (loginForm) {
    loginForm.addEventListener('submit', async function (e) {
      e.preventDefault();
      const username = document.getElementById('Username').value;
      const password = document.getElementById('loginPassword').value;
      const loginModal = bootstrap.Modal.getInstance(document.getElementById(MODAL_ID));
      if (loginModal) loginModal.hide();

      try {
        const result = await authService.login(username, password);
        // success: token stored in storage; reload to pick it up
        notify.success('Login successful', `Welcome, ${result.username}!`);
        location.reload();
      } catch (err) {
        notify.error('Login failed', err.message || 'Invalid login');
        if (loginModal) loginModal.show();
      }
    });
  }

  // Handle Signup Submission
  const signupForm = document.getElementById('signupForm');
  if (signupForm) {
    signupForm.addEventListener('submit', async function (e) {
      e.preventDefault();
      const username = document.getElementById('signupName').value;
      const email = document.getElementById('signupEmail').value;
      const password = document.getElementById('signupPassword').value;
      const signupModal = bootstrap.Modal.getInstance(document.getElementById(SIGNUP_MODAL_ID));
      if (signupModal) signupModal.hide();

      try {
        const result = await authService.signup(username, email, password);
        notify.success('Signup successful', `Welcome, ${result.username}!`);
        location.reload();
      } catch (err) {
        notify.error('Signup failed', err.message || 'Could not create account');
        if (signupModal) signupModal.show();
      }
    });
  }
}
