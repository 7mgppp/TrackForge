import axios from 'axios';

export const TOKEN_STORAGE_KEY = 'trackforge_token';

let unauthorizedHandler = null;

export function getStoredToken() {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredToken(token) {
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota/privacy mode errors
  }
}

export function clearStoredToken() {
  setStoredToken('');
}

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

export function extractErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (error && !error.response && (error.code === 'ERR_NETWORK' || error.message === 'Network Error')) {
    return 'Unable to reach the TrackForge server. Please verify the API is running.';
  }
  const details = error?.response?.data?.error?.details;
  if (Array.isArray(details) && details.length > 0 && details[0]?.message) {
    return details[0].message;
  }
  return (
    error?.response?.data?.error?.message ||
    error?.apiMessage ||
    error?.message ||
    fallback
  );
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const requestUrl = error?.config?.url || '';
    const isAuthCredentialRoute =
      requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register');

    error.statusCode = status || 0;
    error.apiCode = error?.response?.data?.error?.code || 'REQUEST_FAILED';
    error.apiMessage = extractErrorMessage(error);
    error.apiDetails = error?.response?.data?.error?.details || null;

    if (status === 401 && !isAuthCredentialRoute && unauthorizedHandler) {
      unauthorizedHandler();
    }

    return Promise.reject(error);
  }
);

export default api;
