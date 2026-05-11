import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditIcon from '@mui/icons-material/Edit';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import PageHeader from '../components/PageHeader';
import { employeesService } from '../services/employeesService';
import { getProjects, isProjectArchived } from '../services/projectsService';
import { isTaskStatus, taskStatuses, tasksService, updateTaskStatus } from '../services/tasksService';

const statusLabels = {
  OPEN: 'Offen',
  IN_PROGRESS: 'In Bearbeitung',
  DONE: 'Erledigt',
};

const statusColors = {
  OPEN: 'default',
  IN_PROGRESS: 'warning',
  DONE: 'success',
};

const initialForm = {
  name: '',
  description: '',
  employeeId: '',
  projectId: '',
  status: 'OPEN',
};

function validate(form, { employees, projects }) {
  const errors = {};

  if (!form.name.trim()) {
    errors.name = 'Name is required';
  }

  if (employees.length === 0) {
    errors.employeeId = 'No employees available. Create an EMPLOYEE user first.';
  } else if (!form.employeeId) {
    errors.employeeId = 'Employee is required';
  }

  if (projects.length === 0) {
    errors.projectId = 'No active projects available.';
  } else if (!form.projectId) {
    errors.projectId = 'Project is required';
  }

  if (!isTaskStatus(form.status)) {
    errors.status = 'Status is required';
  }

  return errors;
}

function buildTaskPayload(form) {
  return {
    name: form.name.trim(),
    description: form.description.trim(),
    employeeId: Number(form.employeeId),
    projectId: Number(form.projectId),
    status: form.status,
  };
}

export default function TasksPage() {
  const [tasks, setTasks] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [updatingStatusId, setUpdatingStatusId] = useState(null);
  const [error, setError] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [formErrors, setFormErrors] = useState({});

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const [nextTasks, nextEmployees, nextProjects] = await Promise.all([
        tasksService.getAll(),
        employeesService.getAll(),
        getProjects(),
      ]);

      setTasks(Array.isArray(nextTasks) ? nextTasks : []);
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

  const employeesById = useMemo(
    () => new Map(employees.map((employee) => [Number(employee.id), employee.name])),
    [employees],
  );
  const projectsById = useMemo(
    () => new Map(projects.map((project) => [Number(project.id), project.name])),
    [projects],
  );
  const activeProjects = useMemo(
    () => projects.filter((project) => !isProjectArchived(project)),
    [projects],
  );
  const selectableProjects = useMemo(() => {
    const editingProjectId = Number(editingTask?.projectId);
    const editingProject = projects.find((project) => Number(project.id) === editingProjectId);

    if (editingProject && isProjectArchived(editingProject)) {
      return [editingProject, ...activeProjects.filter((project) => Number(project.id) !== editingProjectId)];
    }

    return activeProjects;
  }, [activeProjects, editingTask, projects]);

  const openCreateDialog = () => {
    setEditingTask(null);
    setForm(initialForm);
    setFormErrors({});
    setError('');
    setDialogOpen(true);
  };

  const openEditDialog = (task) => {
    setEditingTask(task);
    setForm({
      name: task.name ?? '',
      description: task.description ?? '',
      employeeId: task.employeeId ?? '',
      projectId: task.projectId ?? '',
      status: isTaskStatus(task.status) ? task.status : 'OPEN',
    });
    setFormErrors({});
    setError('');
    setDialogOpen(true);
  };

  const handleFieldChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setFormErrors((current) => ({ ...current, [name]: '' }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const errors = validate(form, { employees, projects: selectableProjects });
    setFormErrors(errors);

    if (Object.keys(errors).length > 0) {
      return;
    }

    setSaving(true);
    setError('');

    try {
      const payload = buildTaskPayload(form);
      await (editingTask ? tasksService.update(editingTask.id, payload) : tasksService.create(payload));
      await loadData();
      setDialogOpen(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStatusChange = async (task, status) => {
    if (!isTaskStatus(status) || status === task.status) {
      return;
    }

    setUpdatingStatusId(task.id);
    setError('');

    try {
      await updateTaskStatus(task.id, status);
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingStatusId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) {
      return;
    }

    setDeleting(true);
    setError('');

    try {
      await tasksService.remove(deleteTarget.id);
      await loadData();
      setDeleteTarget(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Tasks"
        subtitle="Tasks send TaskRequestDto { name, description, employeeId, projectId, status }."
        actionLabel="New task"
        actionIcon={<AddIcon />}
        onAction={openCreateDialog}
      />

      <Stack spacing={2}>
        {error && (
          <Alert severity="error" sx={{ whiteSpace: 'pre-line' }}>
            {error}
          </Alert>
        )}

        <Card>
          <CardContent sx={{ p: { xs: 0, sm: 2 }, '&:last-child': { pb: { xs: 0, sm: 2 } } }}>
            {loading ? (
              <Box sx={{ py: 8, display: 'grid', placeItems: 'center' }}>
                <CircularProgress />
              </Box>
            ) : tasks.length === 0 ? (
              <EmptyState
                title="No tasks yet"
                description="Create the first task for an existing employee and project."
                actionLabel="Create"
                onAction={openCreateDialog}
              />
            ) : (
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>ID</TableCell>
                      <TableCell>Name</TableCell>
                      <TableCell>Employee</TableCell>
                      <TableCell>Project</TableCell>
                      <TableCell>Description</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell>Quick status</TableCell>
                      <TableCell align="right">Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {tasks.map((task) => (
                      <TableRow key={task.id} hover>
                        <TableCell>{task.id}</TableCell>
                        <TableCell>
                          <Typography fontWeight={700}>{task.name}</Typography>
                        </TableCell>
                        <TableCell>{task.employeeName ?? employeesById.get(Number(task.employeeId)) ?? '-'}</TableCell>
                        <TableCell>{task.projectName ?? projectsById.get(Number(task.projectId)) ?? '-'}</TableCell>
                        <TableCell>{task.description || '-'}</TableCell>
                        <TableCell>
                          <Chip
                            size="small"
                            label={statusLabels[task.status] ?? task.status ?? '-'}
                            color={statusColors[task.status] ?? 'default'}
                          />
                        </TableCell>
                        <TableCell sx={{ minWidth: 180 }}>
                          <TextField
                            select
                            size="small"
                            value={isTaskStatus(task.status) ? task.status : 'OPEN'}
                            onChange={(event) => handleQuickStatusChange(task, event.target.value)}
                            SelectProps={{ native: true }}
                            disabled={updatingStatusId === task.id}
                            fullWidth
                          >
                            {taskStatuses.map((status) => (
                              <option key={status} value={status}>
                                {statusLabels[status]}
                              </option>
                            ))}
                          </TextField>
                        </TableCell>
                        <TableCell align="right">
                          <Tooltip title="Edit">
                            <IconButton onClick={() => openEditDialog(task)}>
                              <EditIcon />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Delete">
                            <IconButton color="error" onClick={() => setDeleteTarget(task)}>
                              <DeleteOutlineIcon />
                            </IconButton>
                          </Tooltip>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </CardContent>
        </Card>
      </Stack>

      <Dialog open={dialogOpen} onClose={saving ? undefined : () => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <Box component="form" onSubmit={handleSubmit} noValidate>
          <DialogTitle>{editingTask ? 'Edit task' : 'Create task'}</DialogTitle>
          <DialogContent>
            <Stack spacing={2.5} sx={{ pt: 1 }}>
              <TextField
                label="Name"
                name="name"
                value={form.name}
                onChange={handleFieldChange}
                error={Boolean(formErrors.name)}
                helperText={formErrors.name}
                required
                fullWidth
              />
              <TextField
                label="Description"
                name="description"
                value={form.description}
                onChange={handleFieldChange}
                multiline
                minRows={3}
                fullWidth
              />
              <TextField
                select
                label="Employee"
                name="employeeId"
                value={form.employeeId}
                onChange={handleFieldChange}
                InputLabelProps={{ shrink: true }}
                SelectProps={{ native: true }}
                error={Boolean(formErrors.employeeId)}
                helperText={
                  formErrors.employeeId ||
                  (employees.length === 0 ? 'No employees available. Create an EMPLOYEE user first.' : '')
                }
                required
                fullWidth
              >
                <option value="">{employees.length === 0 ? 'No employees available' : 'Select employee'}</option>
                {employees.map((employee) => (
                  <option key={employee.id} value={employee.id}>
                    {employee.name}
                  </option>
                ))}
              </TextField>
              <TextField
                select
                label="Project"
                name="projectId"
                value={form.projectId}
                onChange={handleFieldChange}
                InputLabelProps={{ shrink: true }}
                SelectProps={{ native: true }}
                error={Boolean(formErrors.projectId)}
                helperText={formErrors.projectId || (selectableProjects.length === 0 ? 'No active projects available.' : '')}
                required
                fullWidth
              >
                <option value="">{selectableProjects.length === 0 ? 'No active projects available' : 'Select project'}</option>
                {selectableProjects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {isProjectArchived(project) ? `${project.name} (archived)` : project.name}
                  </option>
                ))}
              </TextField>
              <TextField
                select
                label="Status"
                name="status"
                value={form.status}
                onChange={handleFieldChange}
                InputLabelProps={{ shrink: true }}
                SelectProps={{ native: true }}
                error={Boolean(formErrors.status)}
                helperText={formErrors.status}
                required
                fullWidth
              >
                {taskStatuses.map((status) => (
                  <option key={status} value={status}>
                    {statusLabels[status]}
                  </option>
                ))}
              </TextField>
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDialogOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" variant="contained" disabled={saving}>
              {saving ? 'Saving...' : 'Save'}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete task"
        description={`Delete "${deleteTarget?.name ?? 'this task'}"? This action cannot be undone.`}
        loading={deleting}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </>
  );
}
