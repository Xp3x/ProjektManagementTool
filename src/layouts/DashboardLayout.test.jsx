import { screen, within } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import DashboardLayout from './DashboardLayout.jsx';
import { renderWithProviders } from '../test/test-utils.jsx';

function renderDashboard(role) {
  return renderWithProviders(
    <Routes>
      <Route element={<DashboardLayout />}>
        <Route path="/dashboard" element={<div>Dashboard content</div>} />
      </Route>
    </Routes>,
    { route: '/dashboard', user: { username: role.toLowerCase(), role } },
  );
}

function sidebar() {
  return screen.getAllByRole('navigation')[0];
}

describe('DashboardLayout role-based navigation', () => {
  it('shows admin-only user management for ADMIN', () => {
    renderDashboard('ADMIN');

    expect(within(sidebar()).getByText('User Management')).toBeInTheDocument();
    expect(within(sidebar()).getByText('Projects')).toBeInTheDocument();
    expect(within(sidebar()).getByText('Tasks')).toBeInTheDocument();
    expect(within(sidebar()).getByText('Customers')).toBeInTheDocument();
  });

  it('shows project lead navigation and hides unauthorized admin items', () => {
    renderDashboard('PROJECTLEAD');

    expect(within(sidebar()).getByText('Projects')).toBeInTheDocument();
    expect(within(sidebar()).getByText('Employees')).toBeInTheDocument();
    expect(within(sidebar()).getByText('Tasks')).toBeInTheDocument();
    expect(within(sidebar()).queryByText('User Management')).not.toBeInTheDocument();
    expect(within(sidebar()).queryByText('Customers')).not.toBeInTheDocument();
  });

  it('shows employee navigation and hides employees management', () => {
    renderDashboard('EMPLOYEE');

    expect(within(sidebar()).getByText('Projects')).toBeInTheDocument();
    expect(within(sidebar()).getByText('Tasks')).toBeInTheDocument();
    expect(within(sidebar()).queryByText('Employees')).not.toBeInTheDocument();
    expect(within(sidebar()).queryByText('User Management')).not.toBeInTheDocument();
  });

  it('shows customer projects only from the functional sections', () => {
    renderDashboard('CUSTOMER');

    expect(within(sidebar()).getByText('Projects')).toBeInTheDocument();
    expect(within(sidebar()).queryByText('Tasks')).not.toBeInTheDocument();
    expect(within(sidebar()).queryByText('Employees')).not.toBeInTheDocument();
    expect(within(sidebar()).queryByText('User Management')).not.toBeInTheDocument();
  });
});
