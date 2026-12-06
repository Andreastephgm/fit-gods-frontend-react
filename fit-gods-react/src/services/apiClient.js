const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080';

let authToken = null;
let currentUser = null;
let userGoalWeight = null;

export function setAuthToken(token) {
  authToken = token ? String(token).replace(/^Bearer\s+/i, '').trim() : null;
}

export function getAuthToken() {
  return authToken;
}

export function clearAuthToken() {
  authToken = null;
  currentUser = null;
  userGoalWeight = null;
}

export function setCurrentUserMemory(user) {
  currentUser = user || null;
}

export function getCurrentUserMemory() {
  return currentUser;
}

export function setGoalWeightMemory(weight) {
  if (weight === null || weight === undefined || weight === '') {
    userGoalWeight = null;
    return;
  }
  const num = Number(weight);
  userGoalWeight = !Number.isNaN(num) && num > 0 ? num : null;
}

export function getGoalWeightMemory() {
  return userGoalWeight;
}

export function getAuthHeaders() {
  const headers = {
    'Content-Type': 'application/json',
  };

  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  return headers;
}

export async function authFetch(endpoint, options = {}) {
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;

  const response = await fetch(`${API_URL}${cleanEndpoint}`, {
    ...options,
    headers: {
      ...getAuthHeaders(),
      ...(options.headers || {}),
    },
  });

  if (response.status === 401) {
    authToken = null;
  }

  return response;
}