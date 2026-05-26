import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  Grid,
  IconButton,
  InputLabel,
  LinearProgress,
  ListItemText,
  MenuItem,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import ArchiveOutlinedIcon from '@mui/icons-material/ArchiveOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditIcon from '@mui/icons-material/Edit';
import FolderOpenIcon from '@mui/icons-material/FolderOpen';
import GroupsIcon from '@mui/icons-material/Groups';
import TaskAltIcon from '@mui/icons-material/TaskAlt';
import UnarchiveOutlinedIcon from '@mui/icons-material/UnarchiveOutlined';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import PageHeader from '../components/PageHeader';
import StatCard from '../components/StatCard';
import { useAuth } from '../hooks/useAuth';
import { customersService } from '../services/customersService';
import { employeesService } from '../services/employeesService';
import { projectLeadsService } from '../services/projectLeadsService';
import {
  assignProjectEmployee,
  archiveProject,
  createProject,
  deleteProject,
  getProjects,
  isProjectArchived,
  restoreProject,
  updateProject,
} from '../services/projectsService';

const initialForm = {
  name: '',
  customerId: '',
  projectleadId: '',
};

function validate(form, { customers, projectleads }) {
  const errors = {};

  if (!form.name.trim()) {
    errors.name = 'Name is required';
  }

  if (customers.length === 0) {
    errors.customerId = 'No customers available. Create a CUSTOMER user first.';
  } else if (!form.customerId) {
    errors.customerId = 'Customer is required';
  }

  if (projectleads.length === 0) {
    errors.projectleadId = 'No project leads available. Create a PROJECTLEAD user first.';
  } else if (!form.projectleadId) {
    errors.projectleadId = 'Project lead is required';
  }

  return errors;
}

function buildProjectPayload(form) {
  return {
    name: form.name.trim(),
    customerId: Number(form.customerId),
    projectleadId: Number(form.projectleadId),
  };
}

function getProjectProgress(project) {
  const totalTasks = Number(project.totalTasks ?? 0);
  const doneTasks = Number(project.doneTasks ?? 0);
  const progressPercent = Number(project.progressPercent ?? 0);
  const normalizedProgress = Number.isFinite(progressPercent) ? progressPercent : 0;

  return {
    totalTasks,
    doneTasks,
    progressPercent: Math.min(Math.max(normalizedProgress, 0), 100),
  };
}

export default function ProjectsPage() {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [projectleads, setProjectleads] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [assignmentDialogOpen, setAssignmentDialogOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [assignmentProject, setAssignmentProject] = useState(null);
  const [selectedEmployeeIds, setSelectedEmployeeIds] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [formErrors, setFormErrors] = useState({});
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [projectFilter, setProjectFilter] = useState('active');
  const canManageProjects = ['ADMIN', 'PROJECTLEAD'].includes(user?.role);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const [nextProjects, nextCustomers, nextProjectleads, nextEmployees] = await Promise.all([
        getProjects(),
        customersService.getAll(),
        projectLeadsService.getAll(),
        employeesService.getAll(),
      ]);

      setProjects(Array.isArray(nextProjects) ? nextProjects : []);
      setCustomers(Array.isArray(nextCustomers) ? nextCustomers : []);
      setProjectleads(Array.isArray(nextProjectleads) ? nextProjectleads : []);
      setEmployees(Array.isArray(nextEmployees) ? nextEmployees : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const stats = useMemo(() => {
    const assignedEmployees = new Set(projects.flatMap((project) => project.employeeIds ?? []));
    const projectsWithTasks = projects.filter((project) => Number(project.totalTasks ?? 0) > 0).length;

    return {
      total: projects.length,
      assignedEmployees: assignedEmployees.size,
      projectsWithTasks,
    };
  }, [projects]);

  const activeProjects = useMemo(
    () => projects.filter((project) => !isProjectArchived(project)),
    [projects],
  );

  const archivedProjects = useMemo(
    () => projects.filter((project) => isProjectArchived(project)),
    [projects],
  );

  const filteredProjects = useMemo(() => {
    if (projectFilter === 'archived') {
      return archivedProjects;
    }

    if (projectFilter === 'all') {
      return projects;
    }

    return activeProjects;
  }, [activeProjects, archivedProjects, projectFilter, projects]);

  const openCreateDialog = () => {
    if (!canManageProjects) {
      return;
    }

    setEditingProject(null);
    setForm(initialForm);
    setFormErrors({});
    setError('');
    setDialogOpen(true);
  };

  const openEditDialog = (project) => {
    if (!canManageProjects) {
      return;
    }

    setEditingProject(project);
    setForm({
      name: project.name ?? '',
      customerId: project.customerId ?? '',
      projectleadId: project.projectleadId ?? '',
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

  const openAssignmentDialog = (project) => {
    if (!canManageProjects || isProjectArchived(project)) {
      return;
    }

    const availableEmployeeIds = new Set(employees.map((employee) => Number(employee.id)));
    const projectEmployeeIds = (project.employeeIds ?? [])
      .map((employeeId) => Number(employeeId))
      .filter((employeeId) => availableEmployeeIds.has(employeeId));

    setAssignmentProject(project);
    setSelectedEmployeeIds(projectEmployeeIds);
    setError('');
    setAssignmentDialogOpen(true);
  };

  const closeAssignmentDialog = () => {
    setAssignmentDialogOpen(false);
    setAssignmentProject(null);
    setSelectedEmployeeIds([]);
  };

  const handleEmployeeSelectionChange = (event) => {
    const value = event.target.value;
    const selectedValues = typeof value === 'string' ? value.split(',') : value;
    const availableEmployeeIds = new Set(employees.map((employee) => Number(employee.id)));

    setSelectedEmployeeIds(
      selectedValues
        .map((employeeId) => Number(employeeId))
        .filter((employeeId) => availableEmployeeIds.has(employeeId)),
    );
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const errors = validate(form, { customers, projectleads });
    setFormErrors(errors);

    if (Object.keys(errors).length > 0) {
      return;
    }

    setSaving(true);
    setError('');

    try {
      const payload = buildProjectPayload(form);
      const savedProject = editingProject
        ? await updateProject(editingProject.id, payload)
        : await createProject(payload);

      setProjects((current) =>
        editingProject
          ? current.map((project) => (project.id === editingProject.id ? savedProject : project))
          : [...current, savedProject],
      );
      setDialogOpen(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) {
      return;
    }

    setDeleting(true);
    setError('');

    try {
      await deleteProject(deleteTarget.id);
      setProjects((current) => current.filter((project) => project.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setDeleting(false);
    }
  };

  const handleAssignEmployees = async (event) => {
    event.preventDefault();

    if (!assignmentProject || employees.length === 0) {
      return;
    }

    setSaving(true);
    setError('');

    try {
      const currentEmployeeIds = new Set((assignmentProject.employeeIds ?? []).map((employeeId) => Number(employeeId)));
      const employeeIdsToAdd = selectedEmployeeIds.filter((employeeId) => !currentEmployeeIds.has(Number(employeeId)));

      if (employeeIdsToAdd.length === 0) {
        setError('Select at least one new employee to assign.');
        return;
      }

      await Promise.all(
        employeeIdsToAdd.map((employeeId) => assignProjectEmployee(assignmentProject.id, employeeId)),
      );
      const [nextProjects, nextEmployees] = await Promise.all([
        getProjects(),
        employeesService.getAll(),
      ]);
      setProjects(Array.isArray(nextProjects) ? nextProjects : []);
      setEmployees(Array.isArray(nextEmployees) ? nextEmployees : []);
      closeAssignmentDialog();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleArchive = async (project) => {
    if (!canManageProjects || !project || isProjectArchived(project)) {
      return;
    }

    setSaving(true);
    setError('');

    try {
      await archiveProject(project.id);
      const nextProjects = await getProjects();
      setProjects(Array.isArray(nextProjects) ? nextProjects : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleRestore = async (project) => {
    if (!canManageProjects || !project || !isProjectArchived(project)) {
      return;
    }

    setSaving(true);
    setError('');

    try {
      await restoreProject(project.id);
      const nextProjects = await getProjects();
      setProjects(Array.isArray(nextProjects) ? nextProjects : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Projects"
        actionLabel={canManageProjects ? 'New project' : undefined}
        actionIcon={<AddIcon />}
        onAction={openCreateDialog}
      />

      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        <Grid item xs={12} md={4}>
          <StatCard label="Total projects" value={stats.total} icon={<FolderOpenIcon color="primary" />} />
        </Grid>
        <Grid item xs={12} md={4}>
          <StatCard label="Assigned employees" value={stats.assignedEmployees} icon={<GroupsIcon color="secondary" />} />
        </Grid>
        <Grid item xs={12} md={4}>
          <StatCard label="Projects with tasks" value={stats.projectsWithTasks} icon={<TaskAltIcon color="success" />} />
        </Grid>
      </Grid>

      <Stack spacing={2}>
        {error && (
          <Alert severity="error" sx={{ whiteSpace: 'pre-line' }}>
            {error}
          </Alert>
        )}

        <ToggleButtonGroup
          value={projectFilter}
          exclusive
          onChange={(_, value) => value && setProjectFilter(value)}
          size="small"
          aria-label="Project filter"
        >
          <ToggleButton value="active">Active ({activeProjects.length})</ToggleButton>
          <ToggleButton value="archived">Archived ({archivedProjects.length})</ToggleButton>
          <ToggleButton value="all">All ({projects.length})</ToggleButton>
        </ToggleButtonGroup>

        <Card>
          <CardContent sx={{ p: { xs: 0, sm: 2 }, '&:last-child': { pb: { xs: 0, sm: 2 } } }}>
            {loading ? (
              <Box sx={{ py: 8, display: 'grid', placeItems: 'center' }}>
                <CircularProgress />
              </Box>
            ) : projects.length === 0 ? (
              <EmptyState
                title="No projects yet"
                description="Create the first project using a customer and project lead from the backend."
                actionLabel="Create project"
                onAction={openCreateDialog}
              />
            ) : filteredProjects.length === 0 ? (
              <EmptyState
                title="No projects in this view"
                description="Switch filters to see a different project status."
              />
            ) : (
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>Name</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell>Customer</TableCell>
                      <TableCell>Project lead</TableCell>
                      <TableCell>Tasks</TableCell>
                      <TableCell>Employees</TableCell>
                      <TableCell>Progress</TableCell>
                      <TableCell align="right">Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {filteredProjects.map((project) => {
                      const { totalTasks, doneTasks, progressPercent } = getProjectProgress(project);
                      const archived = isProjectArchived(project);

                      return (
                        <TableRow key={project.id} hover>
                          <TableCell>
                            <Typography fontWeight={700}>{project.name}</Typography>
                          </TableCell>
                          <TableCell>
                            <Chip
                              size="small"
                              label={archived ? 'Archived' : 'Active'}
                              color={archived ? 'default' : 'success'}
                            />
                          </TableCell>
                          <TableCell>{project.customerName ?? '-'}</TableCell>
                          <TableCell>{project.projectleadName ?? '-'}</TableCell>
                          <TableCell>{totalTasks}</TableCell>
                          <TableCell>{project.employeeIds?.length ?? 0}</TableCell>
                          <TableCell sx={{ minWidth: 160 }}>
                            <Stack spacing={0.75}>
                              <LinearProgress variant="determinate" value={progressPercent} />
                              <Typography variant="body2" color="text.secondary">
                                {doneTasks} / {totalTasks} Aufgaben erledigt
                              </Typography>
                              <Typography variant="body2" color="text.secondary">
                                {progressPercent}%
                              </Typography>
                            </Stack>
                          </TableCell>
                          <TableCell align="right">
                            {canManageProjects ? (
                              <>
                                <Tooltip title="Edit project">
                                  <IconButton aria-label="Edit project" onClick={() => openEditDialog(project)}>
                                    <EditIcon />
                                  </IconButton>
                                </Tooltip>
                                <Tooltip title="Assign employees">
                                  <span>
                                    <IconButton
                                      aria-label="Assign employees"
                                      onClick={() => openAssignmentDialog(project)}
                                      disabled={archived || saving}
                                    >
                                      <GroupsIcon />
                                    </IconButton>
                                  </span>
                                </Tooltip>
                                {archived ? (
                                  <Tooltip title="Restore project">
                                    <span>
                                      <IconButton
                                        aria-label="Restore project"
                                        onClick={() => handleRestore(project)}
                                        disabled={saving}
                                      >
                                        <UnarchiveOutlinedIcon />
                                      </IconButton>
                                    </span>
                                  </Tooltip>
                                ) : (
                                  <Tooltip title="Archive project">
                                    <span>
                                      <IconButton
                                        aria-label="Archive project"
                                        onClick={() => handleArchive(project)}
                                        disabled={saving}
                                      >
                                        <ArchiveOutlinedIcon />
                                      </IconButton>
                                    </span>
                                  </Tooltip>
                                )}
                                <Tooltip title="Delete project">
                                  <IconButton
                                    aria-label="Delete project"
                                    color="error"
                                    onClick={() => setDeleteTarget(project)}
                                  >
                                    <DeleteOutlineIcon />
                                  </IconButton>
                                </Tooltip>
                              </>
                            ) : (
                              <Typography variant="body2" color="text.secondary">
                                View only
                              </Typography>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </CardContent>
        </Card>
      </Stack>

      <Dialog open={dialogOpen} onClose={saving ? undefined : () => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <Box component="form" onSubmit={handleSubmit} noValidate>
          <DialogTitle>{editingProject ? 'Edit project' : 'Create project'}</DialogTitle>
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
                select
                label="Customer"
                name="customerId"
                value={form.customerId}
                onChange={handleFieldChange}
                InputLabelProps={{ shrink: true }}
                SelectProps={{ native: true }}
                error={Boolean(formErrors.customerId)}
                helperText={
                  formErrors.customerId ||
                  (customers.length === 0 ? 'No customers available. Create a CUSTOMER user first.' : '')
                }
                required
                fullWidth
              >
                <option value="">
                  {customers.length === 0 ? 'No customers available' : 'Select customer'}
                </option>
                {customers.map((customer) => (
                  <option key={customer.id} value={customer.id}>
                    {customer.name}
                  </option>
                ))}
              </TextField>
              <TextField
                select
                label="Project lead"
                name="projectleadId"
                value={form.projectleadId}
                onChange={handleFieldChange}
                InputLabelProps={{ shrink: true }}
                SelectProps={{ native: true }}
                error={Boolean(formErrors.projectleadId)}
                helperText={
                  formErrors.projectleadId ||
                  (projectleads.length === 0
                    ? 'No project leads available. Create a PROJECTLEAD user first.'
                    : '')
                }
                required
                fullWidth
              >
                <option value="">
                  {projectleads.length === 0 ? 'No project leads available' : 'Select project lead'}
                </option>
                {projectleads.map((projectlead) => (
                  <option key={projectlead.id} value={projectlead.id}>
                    {projectlead.name}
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
              {saving ? 'Saving...' : 'Save project'}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      <Dialog
        open={assignmentDialogOpen}
        onClose={saving ? undefined : closeAssignmentDialog}
        maxWidth="sm"
        fullWidth
      >
        <Box component="form" onSubmit={handleAssignEmployees} noValidate>
          <DialogTitle>Assign employees</DialogTitle>
          <DialogContent>
            <Stack spacing={2.5} sx={{ pt: 1 }}>
              <Typography variant="body2" color="text.secondary">
                {assignmentProject?.name ?? 'Project'}
              </Typography>
              <FormControl fullWidth disabled={employees.length === 0}>
                <InputLabel id="project-employees-label">Employees</InputLabel>
                <Select
                  labelId="project-employees-label"
                  multiple
                  value={selectedEmployeeIds}
                  onChange={handleEmployeeSelectionChange}
                  label="Employees"
                  renderValue={(selected) =>
                    selected
                      .map((employeeId) => employees.find((employee) => Number(employee.id) === Number(employeeId))?.name)
                      .filter(Boolean)
                      .join(', ')
                  }
                >
                  {employees.map((employee) => (
                    <MenuItem key={employee.id} value={Number(employee.id)}>
                      <Checkbox checked={selectedEmployeeIds.includes(Number(employee.id))} />
                      <ListItemText primary={employee.name} />
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              {employees.length === 0 && (
                <Alert severity="info">
                  No employees available. An admin must create EMPLOYEE accounts first.
                </Alert>
              )}
              {employees.length > 0 && (
                <Alert severity="info">
                  This action adds employees only. Existing project assignments are kept.
                </Alert>
              )}
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={closeAssignmentDialog} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" variant="contained" disabled={saving || employees.length === 0}>
              {saving ? 'Saving...' : 'Save employees'}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete project"
        description={`Delete "${deleteTarget?.name ?? 'this project'}"? This action cannot be undone.`}
        loading={deleting}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </>
  );
}
