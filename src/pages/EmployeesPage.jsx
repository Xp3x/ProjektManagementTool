import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import AssignmentIndIcon from '@mui/icons-material/AssignmentInd';
import EmptyState from '../components/EmptyState';
import PageHeader from '../components/PageHeader';
import { employeesService } from '../services/employeesService';
import { assignProjectEmployee, getProjects, isProjectArchived } from '../services/projectsService';

const initialForm = {
  employeeId: '',
  projectId: '',
};

function validate(form, { employees, projects }) {
  const errors = {};

  if (employees.length === 0) {
    errors.employeeId = 'No employees available. An admin must create EMPLOYEE accounts first.';
  } else if (!form.employeeId) {
    errors.employeeId = 'Employee is required';
  }

  if (projects.length === 0) {
    errors.projectId = 'No active projects available.';
  } else if (!form.projectId) {
    errors.projectId = 'Project is required';
  }

  return errors;
}

export default function EmployeesPage() {
  const [employees, setEmployees] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [formErrors, setFormErrors] = useState({});

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const [nextEmployees, nextProjects] = await Promise.all([
        employeesService.getAll(),
        getProjects(),
      ]);

      setEmployees(Array.isArray(nextEmployees) ? nextEmployees : []);
      setProjects(Array.isArray(nextProjects) ? nextProjects : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const projectNamesById = useMemo(
    () => new Map(projects.map((project) => [Number(project.id), project.name])),
    [projects],
  );
  const activeProjects = useMemo(
    () => projects.filter((project) => !isProjectArchived(project)),
    [projects],
  );

  const openAssignDialog = () => {
    setForm(initialForm);
    setFormErrors({});
    setError('');
    setSuccess('');
    setDialogOpen(true);
  };

  const closeAssignDialog = () => {
    setDialogOpen(false);
  };

  const handleFieldChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setFormErrors((current) => ({ ...current, [name]: '' }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const errors = validate(form, { employees, projects: activeProjects });
    setFormErrors(errors);

    if (Object.keys(errors).length > 0) {
      return;
    }

    const selectedEmployeeId = Number(form.employeeId);
    const selectedProjectId = Number(form.projectId);
    const employeeExists = employees.some((employee) => Number(employee.id) === selectedEmployeeId);
    const projectExists = activeProjects.some((project) => Number(project.id) === selectedProjectId);

    if (!employeeExists || !projectExists) {
      setError('Select an existing employee and project from the lists.');
      setSuccess('');
      return;
    }

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      await assignProjectEmployee(selectedProjectId, selectedEmployeeId);
      await loadData();
      setDialogOpen(false);
      setSuccess('Employee assigned to project.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Employees"
        subtitle="Assign existing Employee profiles to projects. Employee profiles are created from EMPLOYEE user accounts."
        actionLabel="Assign employee"
        actionIcon={<AssignmentIndIcon />}
        onAction={openAssignDialog}
      />

      <Stack spacing={2}>
        {error && (
          <Alert severity="error" sx={{ whiteSpace: 'pre-line' }}>
            {error}
          </Alert>
        )}

        {success && (
          <Alert severity="success">
            {success}
          </Alert>
        )}

        {employees.length === 0 && !loading && (
          <Alert severity="info">
            No employees available. An admin must create EMPLOYEE accounts first.
          </Alert>
        )}

        {activeProjects.length === 0 && !loading && (
          <Alert severity="info">
            No active projects available.
          </Alert>
        )}

        <Card>
          <CardContent sx={{ p: { xs: 0, sm: 2 }, '&:last-child': { pb: { xs: 0, sm: 2 } } }}>
            {loading ? (
              <Box sx={{ py: 8, display: 'grid', placeItems: 'center' }}>
                <CircularProgress />
              </Box>
            ) : employees.length === 0 ? (
              <EmptyState
                title="No employees yet"
                description="No employees available. An admin must create EMPLOYEE accounts first."
              />
            ) : (
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>ID</TableCell>
                      <TableCell>Name</TableCell>
                      <TableCell>Project</TableCell>
                      <TableCell>Project ID</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {employees.map((employee) => (
                      <TableRow key={employee.id} hover>
                        <TableCell>{employee.id}</TableCell>
                        <TableCell>
                          <Typography fontWeight={700}>{employee.name}</Typography>
                        </TableCell>
                        <TableCell>
                          {employee.projectName ??
                            projectNamesById.get(Number(employee.projectId)) ??
                            '-'}
                        </TableCell>
                        <TableCell>{employee.projectId ?? '-'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </CardContent>
        </Card>
      </Stack>

      <Dialog open={dialogOpen} onClose={saving ? undefined : closeAssignDialog} maxWidth="sm" fullWidth>
        <Box component="form" onSubmit={handleSubmit} noValidate>
          <DialogTitle>Assign employee to project</DialogTitle>
          <DialogContent>
            <Stack spacing={2.5} sx={{ pt: 1 }}>
              <TextField
                select
                label="Select employee"
                name="employeeId"
                value={form.employeeId}
                onChange={handleFieldChange}
                InputLabelProps={{ shrink: true }}
                SelectProps={{ native: true }}
                error={Boolean(formErrors.employeeId)}
                helperText={
                  formErrors.employeeId ||
                  (employees.length === 0
                    ? 'No employees available. An admin must create EMPLOYEE accounts first.'
                    : '')
                }
                required
                fullWidth
              >
                <option value="">
                  {employees.length === 0 ? 'No employees available' : 'Select employee'}
                </option>
                {employees.map((employee) => (
                  <option key={employee.id} value={employee.id}>
                    {employee.name}
                  </option>
                ))}
              </TextField>

              <TextField
                select
                label="Select project"
                name="projectId"
                value={form.projectId}
                onChange={handleFieldChange}
                InputLabelProps={{ shrink: true }}
                SelectProps={{ native: true }}
                error={Boolean(formErrors.projectId)}
                helperText={formErrors.projectId || (activeProjects.length === 0 ? 'No active projects available.' : '')}
                required
                fullWidth
              >
                <option value="">
                  {activeProjects.length === 0 ? 'No active projects available' : 'Select project'}
                </option>
                {activeProjects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </TextField>
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={closeAssignDialog} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" variant="contained" disabled={saving || employees.length === 0 || activeProjects.length === 0}>
              {saving ? 'Saving...' : 'Save assignment'}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </>
  );
}
