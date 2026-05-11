import { apiClient } from './apiClient';

const endpoint = '/user-accounts';

export function toCreateUserAccountRequestDto(account) {
  return {
    username: account.username?.trim(),
    password: account.password,
    role: account.role,
    enabled: account.enabled === true,
  };
}

export function toUpdateUserAccountRequestDto(account) {
  return {
    username: account.username?.trim(),
    role: account.role,
    enabled: account.enabled === true,
  };
}

export async function getUserAccounts() {
  const { data } = await apiClient.get(endpoint);
  return data;
}

export async function getUserAccount(id) {
  const { data } = await apiClient.get(`${endpoint}/${id}`);
  return data;
}

export async function createUserAccount(account) {
  const { data } = await apiClient.post(endpoint, toCreateUserAccountRequestDto(account));
  return data;
}

export async function updateUserAccount(id, account) {
  const { data } = await apiClient.put(`${endpoint}/${id}`, toUpdateUserAccountRequestDto(account));
  return data;
}

export async function deleteUserAccount(id) {
  await apiClient.delete(`${endpoint}/${id}`);
}
