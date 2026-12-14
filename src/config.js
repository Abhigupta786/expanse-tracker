// Single source of truth for the API base URL.
// Override with VITE_API_BASE_URL in .env (see .env.example).
// Default: localhost dev -> local API, any other host -> production Render API.
const PROD_API_URL = 'https://expensetrackerapi2-0.onrender.com';
const LOCAL_API_URL = 'http://localhost:5000';

function resolveApiBaseUrl() {
  const fromEnv = import.meta.env?.VITE_API_BASE_URL;
  if (fromEnv) return fromEnv.replace(/\/$/, '');
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1' ? LOCAL_API_URL : PROD_API_URL;
}

export const API_BASE_URL = resolveApiBaseUrl();

export const STORAGE_KEYS = {
  token: 'token',
  username: 'username',
  activeSection: 'activeSection',
};

export const HTTP_STATUS = {
  UNAUTHORIZED: 401,
};
