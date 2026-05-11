import { apiClient } from './apiClient';

const currentUserKey = 'pmt_current_user';

export async function login(credentials) {
  const { data } = await apiClient.post('/auth/login', {
    username: credentials.username?.trim(),
    password: credentials.password,
  });
  return data;
}

export function logout() {
  localStorage.removeItem(currentUserKey);
}

export function getStoredUser() {
  const rawUser = localStorage.getItem(currentUserKey);

  if (!rawUser) {
    return null;
  }

  try {
    return JSON.parse(rawUser);
  } catch {
    localStorage.removeItem(currentUserKey);
    return null;
  }
}

export function storeUser(user) {
  localStorage.setItem(currentUserKey, JSON.stringify(user));
}
