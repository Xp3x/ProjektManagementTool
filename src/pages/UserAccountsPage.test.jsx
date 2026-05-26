import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import UserAccountsPage from './UserAccountsPage.jsx';
import { renderRouteWithAuth } from '../test/test-utils.jsx';
import {
  createUserAccount,
  getUserAccounts,
} from '../services/userAccountsService.js';

vi.mock('../services/userAccountsService.js', () => ({
  createUserAccount: vi.fn(),
  deleteUserAccount: vi.fn(),
  getUserAccounts: vi.fn(),
  updateUserAccount: vi.fn(),
}));

vi.mock('../services/customersService.js', () => ({
  customersService: { getAll: vi.fn().mockResolvedValue([]) },
}));

vi.mock('../services/employeesService.js', () => ({
  employeesService: { getAll: vi.fn().mockResolvedValue([]) },
}));

vi.mock('../services/projectLeadsService.js', () => ({
  projectLeadsService: { getAll: vi.fn().mockResolvedValue([]) },
}));

function renderUserAccounts() {
  getUserAccounts.mockResolvedValue([]);
  return renderRouteWithAuth(<UserAccountsPage />, {
    user: { id: 1, username: 'admin', role: 'ADMIN' },
  });
}

describe('UserAccountsPage', () => {
  it('lets an admin open the create user dialog', async () => {
    const user = userEvent.setup();
    renderUserAccounts();

    await user.click(await screen.findByRole('button', { name: /new user/i }));

    expect(screen.getByRole('dialog', { name: /create user account/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/username/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
  });

  it('sends the create user dto and never sends passwordHash', async () => {
    const user = userEvent.setup();
    createUserAccount.mockResolvedValue({ id: 11, username: 'new.user', role: 'EMPLOYEE', enabled: true });
    getUserAccounts.mockResolvedValueOnce([]).mockResolvedValueOnce([]);
    renderRouteWithAuth(<UserAccountsPage />, {
      user: { id: 1, username: 'admin', role: 'ADMIN' },
    });

    await user.click(await screen.findByRole('button', { name: /new user/i }));
    await user.type(screen.getByLabelText(/username/i), ' new.user ');
    await user.type(screen.getByLabelText(/password/i), 'secret123');
    await user.selectOptions(screen.getByLabelText(/role/i), 'EMPLOYEE');
    await user.click(screen.getByRole('button', { name: /save user/i }));

    await waitFor(() => {
      expect(createUserAccount).toHaveBeenCalledWith({
        username: ' new.user ',
        password: 'secret123',
        role: 'EMPLOYEE',
        enabled: true,
      });
    });
    expect(createUserAccount.mock.calls[0][0]).not.toHaveProperty('passwordHash');
  });

  it('shows validation errors for missing create user fields', async () => {
    const user = userEvent.setup();
    renderUserAccounts();

    await user.click(await screen.findByRole('button', { name: /new user/i }));
    await user.click(screen.getByRole('button', { name: /save user/i }));

    expect(await screen.findByText('Username is required')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
    expect(screen.getByText('Role is required')).toBeInTheDocument();
    expect(createUserAccount).not.toHaveBeenCalled();
  });
});
