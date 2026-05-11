import { Navigate, Route, Routes } from 'react-router-dom';
import DashboardLayout from '../layouts/DashboardLayout.jsx';
import CustomersPage from '../pages/CustomersPage.jsx';
import DashboardPage from '../pages/DashboardPage.jsx';
import EmployeesPage from '../pages/EmployeesPage.jsx';
import LoginPage from '../pages/LoginPage.jsx';
import ProjectLeadsPage from '../pages/ProjectLeadsPage.jsx';
import ProjectsPage from '../pages/ProjectsPage.jsx';
import TasksPage from '../pages/TasksPage.jsx';
import UserAccountsPage from '../pages/UserAccountsPage.jsx';
import ProtectedRoute from './ProtectedRoute.jsx';
import RoleBasedRoute from './RoleBasedRoute.jsx';

const roles = {
  admin: ['ADMIN'],
  projectlead: ['PROJECTLEAD'],
  employee: ['EMPLOYEE'],
  customer: ['CUSTOMER'],
};

const allRoles = [roles.admin, roles.projectlead, roles.employee, roles.customer].flat();

export function AppRouter() {
  return (
    <Routes>
      <Route path="login" element={<LoginPage />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />

          <Route element={<RoleBasedRoute allowedRoles={allRoles} />}>
            <Route path="dashboard" element={<DashboardPage />} />
          </Route>

          {/* TODO: Backend authorization must enforce these permissions server-side. */}
          <Route element={<RoleBasedRoute allowedRoles={roles.admin} />}>
            <Route path="user-accounts" element={<UserAccountsPage />} />
            <Route path="customers" element={<CustomersPage />} />
            <Route path="projectleads" element={<ProjectLeadsPage />} />
          </Route>

          <Route element={<RoleBasedRoute allowedRoles={allRoles} />}>
            <Route path="projects" element={<ProjectsPage />} />
          </Route>

          <Route element={<RoleBasedRoute allowedRoles={[...roles.admin, ...roles.projectlead]} />}>
            <Route path="employees" element={<EmployeesPage />} />
          </Route>

          <Route element={<RoleBasedRoute allowedRoles={[...roles.admin, ...roles.projectlead, ...roles.employee]} />}>
            <Route path="tasks" element={<TasksPage />} />
          </Route>
        </Route>
      </Route>
      <Route path="register" element={<Navigate to="/login" replace />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
