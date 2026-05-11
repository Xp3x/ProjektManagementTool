import { apiClient } from './apiClient';

export function asNumber(value) {
  if (value === '' || value === null || value === undefined) {
    return null;
  }

  return Number(value);
}

export function createCrudService(endpoint, toRequestDto = (payload) => payload) {
  return {
    async getAll() {
      const { data } = await apiClient.get(endpoint);
      return data;
    },
    async getById(id) {
      const { data } = await apiClient.get(`${endpoint}/${id}`);
      return data;
    },
    async create(payload) {
      const { data } = await apiClient.post(endpoint, toRequestDto(payload));
      return data;
    },
    async update(id, payload) {
      const { data } = await apiClient.put(`${endpoint}/${id}`, toRequestDto(payload));
      return data;
    },
    async remove(id) {
      await apiClient.delete(`${endpoint}/${id}`);
    },
  };
}
