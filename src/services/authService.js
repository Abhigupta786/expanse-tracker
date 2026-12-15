import { apiFetch } from '../core/http.js';
import { storage } from '../core/storage.js';
import { isTokenExpired, getUsernameFromToken } from '../core/auth.js';

const ENDPOINTS = {
  login: '/api/v1/auth/login',
  signup: '/api/v1/auth/signup',
  health: '/api/v1/auth/health',
};

export const authService = {
  /**
   * Check if the API is healthy
   */
  async checkHealth() {
    try {
      const data = await apiFetch(ENDPOINTS.health, { auth: false });
      return data.success && data.data?.status === 'healthy';
    } catch {
      return false;
    }
  },

  /**
   * Login with username and password
   * @param {string} username
   * @param {string} password
   * @returns {Promise<{token: string, username: string}>}
   */
  async login(username, password) {
    const data = await apiFetch(ENDPOINTS.login, {
      method: 'POST',
      body: { username, password },
    });

    if (!data.data?.access_token) {
      throw new Error(data.message || data.error || 'Invalid login');
    }

    const token = data.data.access_token;
    const usernameFromToken = getUsernameFromToken(token) || username;

    storage.setToken(token);
    storage.setUsername(usernameFromToken);

    return { token, username: usernameFromToken };
  },

  /**
   * Sign up a new user
   * @param {string} username
   * @param {string} email
   * @param {string} password
   * @returns {Promise<{token: string, username: string}>}
   */
  async signup(username, email, password) {
    const data = await apiFetch(ENDPOINTS.signup, {
      method: 'POST',
      body: { username, email, password },
    });

    if (!data.data?.access_token) {
      throw new Error(data.message || data.error || 'Signup failed');
    }

    const token = data.data.access_token;
    const usernameFromToken = getUsernameFromToken(token) || username;

    storage.setToken(token);
    storage.setUsername(usernameFromToken);

    return { token, username: usernameFromToken };
  },

  /**
   * Clear session (logout)
   */
  logout() {
    storage.clearSession();
  },

  /**
   * Check if user has valid session
   */
  isAuthenticated() {
    const token = storage.getToken();
    return Boolean(token) && !isTokenExpired(token);
  },

  /**
   * Get current username from storage
   */
  getCurrentUsername() {
    return storage.getUsername() || 'User';
  },
};
