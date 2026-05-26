import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import ProjectsPage from './ProjectsPage.jsx';
import { renderRouteWithAuth } from '../test/test-utils.jsx';
import { customersService } from '../services/customersService.js';
import { employeesService } from '../services/employeesService.js';
import { projectLeadsService } from '../services/projectLeadsService.js';
import {
  archiveProject,
  assignProjectEmployee,
  createProject,
  getProjects,
  restoreProject,
} from '../services/projectsService.js';

vi.mock('../services/customersService.js', () => ({
  customersService: { getAll: vi.fn() },
}));

vi.mock('../services/employeesService.js', () => ({
  employeesService: { getAll: vi.fn() },
}));

vi.mock('../services/projectLeadsService.js', () => ({
  projectLeadsService: { getAll: vi.fn() },
}));

vi.mock('../services/projectsService.js', async (importOriginal) => {
  const actual = await importOriginal();

  return {
    ...actual,
    archiveProject: vi.fn(),
    assignProjectEmployee: vi.fn(),
    createProject: vi.fn(),
    deleteProject: vi.fn(),
    getProjects: vi.fn(),
    restoreProject: vi.fn(),
    updateProject: vi.fn(),
  };
});

const customers = [{ id: 2, name: 'ACME GmbH' }];
const projectleads = [{ id: 5, name: 'Lead One' }];
const employees = [{ id: 42, name: 'Eve Employee' }];

function mockProjectData(projects = []) {
  getProjects.mockResolvedValue(projects);
  customersService.getAll.mockResolvedValue(customers);
  projectLeadsService.getAll.mockResolvedValue(projectleads);
  employeesService.getAll.mockResolvedValue(employees);
}

function renderProjects(role = 'PROJECTLEAD') {
  return renderRouteWithAuth(<ProjectsPage />, {
    user: { id: 1, username: role.toLowerCase(), role },
  });
}

describe('ProjectsPage', () => {
  it('loads customers and project leads into the project form', async () => {
    const user = userEvent.setup();
    mockProjectData();
    renderProjects();

    await user.click(await screen.findByRole('button', { name: /new project/i }));

    expect(customersService.getAll).toHaveBeenCalled();
    expect(projectLeadsService.getAll).toHaveBeenCalled();
    expect(screen.getByRole('option', { name: 'ACME GmbH' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Lead One' })).toBeInTheDocument();
  });

  it('creates projects with only name, customerId and projectleadId', async () => {
    const user = userEvent.setup();
    mockProjectData();
    createProject.mockResolvedValue({ id: 20, name: 'Apollo', customerId: 2, projectleadId: 5 });
    renderProjects();

    await user.click(await screen.findByRole('button', { name: /new project/i }));
    await user.type(screen.getByLabelText(/^name/i), ' Apollo ');
    await user.selectOptions(screen.getByLabelText(/customer/i), '2');
    await user.selectOptions(screen.getByLabelText(/project lead/i), '5');
    await user.click(screen.getByRole('button', { name: /save project/i }));

    await waitFor(() => {
      expect(createProject).toHaveBeenCalledWith({
        name: 'Apollo',
        customerId: 2,
        projectleadId: 5,
      });
    });
  });

  it('shows archived status and progress from task totals', async () => {
    const user = userEvent.setup();
    mockProjectData([
      {
        id: 30,
        name: 'Legacy',
        archived: true,
        totalTasks: 10,
        doneTasks: 4,
        progressPercent: 40,
        employeeIds: [],
      },
    ]);
    renderProjects();

    await user.click(await screen.findByRole('button', { name: /archived/i }));
    expect(await screen.findByText('Legacy')).toBeInTheDocument();
    expect(screen.getByText('Archived')).toBeInTheDocument();
    expect(screen.getByText('4 / 10 Aufgaben erledigt')).toBeInTheDocument();
    expect(screen.getByText('40%')).toBeInTheDocument();
  });

  it('calls archive and restore endpoints from project actions', async () => {
    const user = userEvent.setup();
    mockProjectData([
      { id: 31, name: 'Active project', archived: false, employeeIds: [] },
      { id: 32, name: 'Archived project', archived: true, employeeIds: [] },
    ]);
    archiveProject.mockResolvedValue({});
    restoreProject.mockResolvedValue({});
    renderProjects();

    await screen.findByText('Active project');
    await user.click(screen.getByRole('button', { name: /archive project/i }));
    await waitFor(() => expect(archiveProject).toHaveBeenCalledWith(31));

    await user.click(screen.getByRole('button', { name: /archived/i }));
    await user.click(await screen.findByRole('button', { name: /restore project/i }));
    await waitFor(() => expect(restoreProject).toHaveBeenCalledWith(32));
  });

  it('assigns only existing employees to projects', async () => {
    const user = userEvent.setup();
    mockProjectData([{ id: 33, name: 'Staffed project', archived: false, employeeIds: [] }]);
    assignProjectEmployee.mockResolvedValue({});
    renderProjects();

    await screen.findByText('Staffed project');
    await user.click(screen.getByRole('button', { name: /assign employees/i }));

    expect(screen.getByRole('dialog', { name: /assign employees/i })).toBeInTheDocument();
    expect(employeesService.getAll).toHaveBeenCalled();
    expect(screen.queryByLabelText(/employee name/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/user account/i)).not.toBeInTheDocument();

    fireEvent.mouseDown(screen.getByRole('combobox', { name: /employees/i }));
    await user.click(await screen.findByRole('option', { name: /eve employee/i }));
    await user.keyboard('{Escape}');
    await user.click(screen.getByRole('button', { name: /save employees/i }));

    await waitFor(() => {
      expect(assignProjectEmployee).toHaveBeenCalledWith(33, 42);
    });
  });
});
