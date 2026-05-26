import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { render } from '@testing-library/react';
import { ThemeProvider } from '@mui/material/styles';
import { vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { apiClient } from '../services/apiClient.js';
import { theme } from '../theme.js';
import LoginPage from './LoginPage.jsx';

vi.mock('../services/apiClient.js', () => ({
  apiClient: {
    post: vi.fn(),
    interceptors: {
      response: {
        use: vi.fn(),
      },
    },
  },
}));

function AuthProbe() {
  const { user, logout } = useAuth();

  return (
    <div>
      <span>{user ? `Logged in as ${user.username}` : 'Logged out'}</span>
      <button type="button" onClick={logout}>
        Logout
      </button>
    </div>
  );
}

function renderAuthRoutes() {
  return render(
    <ThemeProvider theme={theme}>
      <AuthProvider>
        <MemoryRouter initialEntries={['/login']}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/dashboard" element={<AuthProbe />} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    </ThemeProvider>,
  );
}

describe('LoginPage', () => {
  it('renders username and password fields', () => {
    renderAuthRoutes();

    expect(screen.getByLabelText(/username/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
  });

  it('shows validation errors for empty fields', async () => {
    const user = userEvent.setup();
    renderAuthRoutes();

    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText('Username is required')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
    expect(apiClient.post).not.toHaveBeenCalled();
  });

  it('submits the correct payload and stores the logged-in user', async () => {
    const user = userEvent.setup();
    const loggedInUser = { id: 7, username: 'ada', role: 'ADMIN' };
    apiClient.post.mockResolvedValueOnce({ data: loggedInUser });
    renderAuthRoutes();

    await user.type(screen.getByLabelText(/username/i), ' ada ');
    await user.type(screen.getByLabelText(/password/i), 'secret123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith('/auth/login', {
        username: 'ada',
        password: 'secret123',
      });
    });
    expect(await screen.findByText('Logged in as ada')).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem('pmt_current_user'))).toEqual(loggedInUser);
  });

  it('clears user state and localStorage on logout', async () => {
    const user = userEvent.setup();
    apiClient.post.mockResolvedValueOnce({ data: { id: 8, username: 'grace', role: 'EMPLOYEE' } });
    renderAuthRoutes();

    await user.type(screen.getByLabelText(/username/i), 'grace');
    await user.type(screen.getByLabelText(/password/i), 'secret123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByText('Logged in as grace')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /logout/i }));

    expect(screen.getByText('Logged out')).toBeInTheDocument();
    expect(localStorage.getItem('pmt_current_user')).toBeNull();
  });
});
