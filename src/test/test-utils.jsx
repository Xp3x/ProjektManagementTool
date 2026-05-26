import { render } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import { vi } from 'vitest';
import { AuthContext } from '../context/AuthContext.jsx';
import { theme } from '../theme.js';

export function renderWithProviders(ui, { route = '/', user = null } = {}) {
  const authValue = {
    user,
    isAuthenticated: Boolean(user),
    login: vi.fn(),
    logout: vi.fn(),
  };

  return {
    authValue,
    ...render(
      <ThemeProvider theme={theme}>
        <AuthContext.Provider value={authValue}>
          <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
        </AuthContext.Provider>
      </ThemeProvider>,
    ),
  };
}

export function renderRouteWithAuth(element, { route = '/', user = null } = {}) {
  return renderWithProviders(
    <Routes>
      <Route path="*" element={element} />
    </Routes>,
    { route, user },
  );
}
