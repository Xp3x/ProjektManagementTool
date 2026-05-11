import { apiClient } from './apiClient';
import { createCrudService, asNumber } from './crudService';

export const taskStatuses = ['OPEN', 'IN_PROGRESS', 'DONE'];

export function isTaskStatus(value) {
  return taskStatuses.includes(value);
}

export function toTaskRequestDto(task) {
  return {
    name: task.name?.trim(),
    description: task.description?.trim() || '',
    employeeId: asNumber(task.employeeId),
    projectId: asNumber(task.projectId),
    status: isTaskStatus(task.status) ? task.status : 'OPEN',
  };
}

export const tasksService = createCrudService('/tasks', toTaskRequestDto);

export async function updateTaskStatus(id, status) {
  if (!isTaskStatus(status)) {
    throw new Error('Invalid task status');
  }

  const { data } = await apiClient.patch(`/tasks/${id}/status`, { status });
  return data;
}
