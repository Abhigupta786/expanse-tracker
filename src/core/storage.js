import { STORAGE_KEYS } from '../config.js';

// Thin wrapper over localStorage for app keys only.
// (Legacy code called localStorage.clear() on expiry — never again;
//  that wiped unrelated keys and other tabs' state.)
export const storage = {
  getToken() {
    return localStorage.getItem(STORAGE_KEYS.token);
  },
  setToken(token) {
    localStorage.setItem(STORAGE_KEYS.token, token);
  },
  getUsername() {
    return localStorage.getItem(STORAGE_KEYS.username);
  },
  setUsername(username) {
    localStorage.setItem(STORAGE_KEYS.username, username);
  },
  getActiveSection() {
    return localStorage.getItem(STORAGE_KEYS.activeSection);
  },
  setActiveSection(section) {
    localStorage.setItem(STORAGE_KEYS.activeSection, section);
  },
  clearSession() {
    localStorage.removeItem(STORAGE_KEYS.token);
    localStorage.removeItem(STORAGE_KEYS.username);
    localStorage.removeItem(STORAGE_KEYS.activeSection);
  },
};
