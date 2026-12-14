/* global atob */
import { storage } from './storage.js';

// Deduplicates isTokenExpired / getUsernameFromToken, which were copy-pasted
// into api.js, group.js and script.js.

export function decodeTokenPayload(token) {
  if (!token) return null;
  try {
    const parts = token.split('.');
    if (parts.length < 2) return null;
    return JSON.parse(atob(parts[1]));
  } catch {
    return null;
  }
}

export function isTokenExpired(token) {
  const payload = decodeTokenPayload(token);
  if (!payload?.exp) return true;
  return payload.exp < Math.floor(Date.now() / 1000);
}

export function getUsernameFromToken(token) {
  const payload = decodeTokenPayload(token);
  return payload?.username || payload?.name || payload?.email || null;
}

export function isAuthenticated() {
  const token = storage.getToken();
  return Boolean(token) && !isTokenExpired(token);
}

export function currentUsername() {
  return storage.getUsername() || getUsernameFromToken(storage.getToken()) || 'User';
}
