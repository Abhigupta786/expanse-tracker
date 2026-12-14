/* global fetch */
import { API_BASE_URL } from '../config.js';
import { storage } from './storage.js';

export class ApiError extends Error {
  constructor(message, status, body) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
  }
}

/**
 * Central API client. Replaces ~26 scattered fetch() calls that each
 * hand-built URLs, headers and error handling.
 *
 * @param {string} path - e.g. '/api/v1/expenses/my-expenses'
 * @param {object} [options]
 * @param {string} [options.method]
 * @param {*} [options.body] - JSON-serializable request body
 * @param {boolean} [options.auth=true] - attach Authorization header
 * @returns {Promise<*>} parsed JSON body
 */
export async function apiFetch(path, { method = 'GET', body, auth = true } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (auth) {
    const token = storage.getToken();
    if (token) headers.Authorization = token;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError('Network error — please check your connection and try again.', 0, null);
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message = data?.message || data?.error || `Request failed (${response.status})`;
    throw new ApiError(message, response.status, data);
  }
  return data;
}
