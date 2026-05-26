import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import TasksPage from './TasksPage.jsx';
import { renderRouteWithAuth } from '../test/test-utils.jsx';
import { employeesService } from '../services/employeesService.js';
import { getProjects } from '../services/projectsService.js';
import { tasksService, updateTaskStatus } from '../services/tasksService.js';

vi.mock('../services/employeesService.js', () => ({
  employeesService: { getAll: vi.fn() },
}));

vi.mock('../services/projectsService.js', async (importOriginal) => {
  const actual = await importOriginal();

  return {
    ...actual,
    getProjects: vi.fn(),
  };
});

vi.mock('../services/tasksService.js', async (importOriginal) => {
  const actual = await importOriginal();

  return {
    ...actual,
    tasksService: {
      create: vi.fn(),
      getAll: vi.fn(),
      remove: vi.fn(),
      update: vi.fn(),
    },
    updateTaskStatus: vi.fn(),
  };
});

const employees = [{ id: 4, name: 'Eve Employee' }];
const projects = [{ id: 9, name: 'Apollo', archived: false }];

function mockTaskData(tasks = []) {
  tasksService.getAll.mockResolvedValue(tasks);
  employeesService.getAll.mockResolvedValue(employees);
  getProjects.mockResolvedValue(projects);
}

function renderTasks() {
  return renderRouteWithAuth(<TasksPage />, {
    user: { id: 1, username: 'lead', role: 'PROJECTLEAD' },
  });
}

describe('TasksPage', () => {
  it('displays task status labels in German', async () => {
    mockTaskData([
      { id: 1, name: 'Open task', employeeId: 4, projectId: 9, status: 'OPEN' },
      { id: 2, name: 'Moving task', employeeId: 4, projectId: 9, status: 'IN_PROGRESS' },
      { id: 3, name: 'Done task', employeeId: 4, projectId: 9, status: 'DONE' },
    ]);
    renderTasks();

    expect(await screen.findByText('Open task')).toBeInTheDocument();
    expect(screen.getAllByText('Offen').length).toBeGreaterThan(0);
    expect(screen.getAllByText('In Bearbeitung').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Erledigt').length).toBeGreaterThan(0);
  });

  it('changes task status through the status endpoint', async () => {
    const user = userEvent.setup();
    mockTaskData([{ id: 12, name: 'Status task', employeeId: 4, projectId: 9, status: 'OPEN' }]);
    updateTaskStatus.mockResolvedValue({});
    renderTasks();

    await screen.findByText('Status task');
    await user.selectOptions(screen.getByDisplayValue('Offen'), 'DONE');

    await waitFor(() => {
      expect(updateTaskStatus).toHaveBeenCalledWith(12, 'DONE');
    });
  });

  it('creates a task with a valid TaskRequestDto shape', async () => {
    const user = userEvent.setup();
    mockTaskData();
    tasksService.create.mockResolvedValue({ id: 13 });
    renderTasks();

    await user.click(await screen.findByRole('button', { name: /new task/i }));
    await user.type(screen.getByLabelText(/^name/i), ' Implement tests ');
    await user.type(screen.getByLabelText(/description/i), ' Cover behavior ');
    await user.selectOptions(screen.getByLabelText(/employee/i), '4');
    await user.selectOptions(screen.getByLabelText(/project/i), '9');
    await user.selectOptions(screen.getByLabelText(/status/i), 'IN_PROGRESS');
    await user.click(screen.getByRole('button', { name: /^save$/i }));

    await waitFor(() => {
      expect(tasksService.create).toHaveBeenCalledWith({
        name: 'Implement tests',
        description: 'Cover behavior',
        employeeId: 4,
        projectId: 9,
        status: 'IN_PROGRESS',
      });
    });
  });
});
