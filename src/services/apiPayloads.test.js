import { describe, expect, it, vi } from 'vitest';
import { apiClient } from './apiClient.js';
import { createProject, archiveProject, restoreProject, assignProjectEmployee } from './projectsService.js';
import { createUserAccount } from './userAccountsService.js';
import { tasksService, updateTaskStatus } from './tasksService.js';

vi.mock('./apiClient.js', () => ({
  apiClient: {
    post: vi.fn().mockResolvedValue({ data: {} }),
    put: vi.fn().mockResolvedValue({ data: {} }),
    patch: vi.fn().mockResolvedValue({ data: {} }),
    delete: vi.fn(),
    get: vi.fn().mockResolvedValue({ data: [] }),
    interceptors: {
      response: {
        use: vi.fn(),
      },
    },
  },
}));

describe('API DTO payloads', () => {
  it('creates users with username, password, role and enabled only', async () => {
    await createUserAccount({
      username: ' alice ',
      password: 'secret123',
      role: 'ADMIN',
      enabled: true,
      passwordHash: 'never-send-this',
    });

    expect(apiClient.post).toHaveBeenCalledWith('/user-accounts', {
      username: 'alice',
      password: 'secret123',
      role: 'ADMIN',
      enabled: true,
    });
    expect(apiClient.post.mock.calls[0][1]).not.toHaveProperty('passwordHash');
  });

  it('creates projects with name, customerId and projectleadId only', async () => {
    await createProject({
      name: ' Apollo ',
      customerId: '2',
      projectleadId: '5',
      totalTasks: 99,
      doneTasks: 10,
    });

    expect(apiClient.post).toHaveBeenCalledWith('/projects', {
      name: 'Apollo',
      customerId: 2,
      projectleadId: 5,
    });
  });

  it('uses archive, restore and employee assignment endpoints', async () => {
    await archiveProject('10');
    await restoreProject('10');
    await assignProjectEmployee('10', '42');

    expect(apiClient.patch).toHaveBeenCalledWith('/projects/10/archive');
    expect(apiClient.patch).toHaveBeenCalledWith('/projects/10/restore');
    expect(apiClient.patch).toHaveBeenCalledWith('/projects/10/employees/42');
  });

  it('creates tasks with a valid TaskRequestDto and updates status through the status endpoint', async () => {
    await tasksService.create({
      name: ' Implement tests ',
      description: ' Cover core behavior ',
      employeeId: '4',
      projectId: '9',
      status: 'IN_PROGRESS',
      employeeName: 'Response only',
    });
    await updateTaskStatus(12, 'DONE');

    expect(apiClient.post).toHaveBeenCalledWith('/tasks', {
      name: 'Implement tests',
      description: 'Cover core behavior',
      employeeId: 4,
      projectId: 9,
      status: 'IN_PROGRESS',
    });
    expect(apiClient.patch).toHaveBeenCalledWith('/tasks/12/status', { status: 'DONE' });
  });
});
