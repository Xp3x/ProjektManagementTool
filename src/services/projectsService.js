import { apiClient } from './apiClient';
import { createCrudService, asNumber } from './crudService';

export function toProjectRequestDto(project) {
  return {
    name: project.name?.trim(),
    customerId: asNumber(project.customerId),
    projectleadId: asNumber(project.projectleadId),
  };
}

const service = createCrudService('/projects', toProjectRequestDto);

export const getProjects = service.getAll;
export const getProject = service.getById;
export const createProject = service.create;
export const updateProject = service.update;
export const deleteProject = service.remove;

export function isProjectArchived(project) {
  return Boolean(project?.archived ?? project?.isArchived ?? false);
}

export async function archiveProject(projectId) {
  const { data } = await apiClient.patch(`/projects/${asNumber(projectId)}/archive`);
  return data;
}

export async function restoreProject(projectId) {
  const { data } = await apiClient.patch(`/projects/${asNumber(projectId)}/restore`);
  return data;
}

export async function assignProjectEmployee(projectId, employeeId) {
  const { data } = await apiClient.patch(
    `/projects/${asNumber(projectId)}/employees/${asNumber(employeeId)}`,
  );
  return data;
}

export async function assignProjectEmployees(projectId, employeeIds) {
  const { data } = await apiClient.put(`/projects/${projectId}/employees`, {
    employeeIds: employeeIds.map((employeeId) => asNumber(employeeId)),
  });
  return data;
}
