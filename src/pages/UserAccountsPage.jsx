import { useCallback, useEffect, useState } from 'react';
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
  FormControlLabel,
  IconButton,
  Stack,
  Switch,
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
import { customersService } from '../services/customersService';
import { employeesService } from '../services/employeesService';
import { projectLeadsService } from '../services/projectLeadsService';
import {
  createUserAccount,
  deleteUserAccount,
  getUserAccounts,
  updateUserAccount,
} from '../services/userAccountsService';

const roles = ['ADMIN', 'PROJECTLEAD', 'EMPLOYEE', 'CUSTOMER'];
const profileRefreshers = {
  PROJECTLEAD: () => projectLeadsService.getAll(),
  EMPLOYEE: () => employeesService.getAll(),
  CUSTOMER: () => customersService.getAll(),
};

const initialForm = {
  username: '',
  password: '',
  role: '',
  enabled: true,
};

function validate(form, isEditing) {
  const errors = {};

  if (!form.username.trim()) {
    errors.username = 'Username is required';
  } else if (form.username.trim().length > 255) {
    errors.username = 'Username must not exceed 255 characters';
  }

  if (!isEditing && !form.password.trim()) {
    errors.password = 'Password is required';
  } else if (!isEditing && form.password.length < 8) {
    errors.password = 'Password must be at least 8 characters';
  } else if (!isEditing && form.password.length > 255) {
    errors.password = 'Password must not exceed 255 characters';
  }

  if (!form.role) {
    errors.role = 'Role is required';
  } else if (!roles.includes(form.role)) {
    errors.role = 'Role must be ADMIN, PROJECTLEAD, EMPLOYEE or CUSTOMER';
  }

  return errors;
}

export default function UserAccountsPage() {
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [formErrors, setFormErrors] = useState({});

  const loadAccounts = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const data = await getUserAccounts();
      setAccounts(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  const openCreateDialog = () => {
    setEditingAccount(null);
    setForm(initialForm);
    setFormErrors({});
    setError('');
    setDialogOpen(true);
  };

  const openEditDialog = (account) => {
    setEditingAccount(account);
    setForm({
      username: account.username ?? '',
      password: '',
      role: account.role ?? '',
      enabled: Boolean(account.enabled),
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

  const handleEnabledChange = (event) => {
    setForm((current) => ({ ...current, enabled: event.target.checked }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const errors = validate(form, Boolean(editingAccount));
    setFormErrors(errors);

    if (Object.keys(errors).length > 0) {
      return;
    }

    setSaving(true);
    setError('');

    try {
      if (editingAccount) {
        const savedAccount = await updateUserAccount(editingAccount.id, form);
        setAccounts((current) =>
          current.map((account) => (account.id === editingAccount.id ? savedAccount : account)),
        );
      } else {
        await createUserAccount(form);
        await Promise.all([getUserAccounts(), profileRefreshers[form.role]?.() ?? Promise.resolve()]).then(
          ([nextAccounts]) => {
            setAccounts(Array.isArray(nextAccounts) ? nextAccounts : []);
          },
        );
      }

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
      await deleteUserAccount(deleteTarget.id);
      setAccounts((current) => current.filter((account) => account.id !== deleteTarget.id));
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
        title="User Management"
        subtitle="Create, edit, deactivate and delete user accounts."
        actionLabel="New user"
        actionIcon={<AddIcon />}
        onAction={openCreateDialog}
      />

      <Stack spacing={2}>
        <Alert severity="info">
          {/* TODO: Replace frontend-only route guarding with backend session or JWT authorization when available. */}
          User management is admin-only in the frontend. The backend must still enforce authorization.
        </Alert>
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
            ) : accounts.length === 0 ? (
              <EmptyState
                title="No user accounts yet"
                description="Create the first user account and assign a role."
                actionLabel="Create user"
                onAction={openCreateDialog}
              />
            ) : (
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>ID</TableCell>
                      <TableCell>Username</TableCell>
                      <TableCell>Role</TableCell>
                      <TableCell>Enabled</TableCell>
                      <TableCell align="right">Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {accounts.map((account) => (
                      <TableRow key={account.id} hover>
                        <TableCell>{account.id}</TableCell>
                        <TableCell>
                          <Typography fontWeight={700}>{account.username}</Typography>
                        </TableCell>
                        <TableCell>{account.role}</TableCell>
                        <TableCell>
                          <Chip
                            size="small"
                            label={account.enabled ? 'Enabled' : 'Disabled'}
                            color={account.enabled ? 'success' : 'default'}
                          />
                        </TableCell>
                        <TableCell align="right">
                          <Tooltip title="Edit user">
                            <IconButton onClick={() => openEditDialog(account)}>
                              <EditIcon />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Delete user">
                            <IconButton color="error" onClick={() => setDeleteTarget(account)}>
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
          <DialogTitle>{editingAccount ? 'Edit user account' : 'Create user account'}</DialogTitle>
          <DialogContent>
            <Stack spacing={2.5} sx={{ pt: 1 }}>
              <TextField
                label="Username"
                name="username"
                value={form.username}
                onChange={handleFieldChange}
                error={Boolean(formErrors.username)}
                helperText={formErrors.username}
                required
                fullWidth
              />
              {!editingAccount && (
                <TextField
                  label="Password"
                  name="password"
                  type="password"
                  value={form.password}
                  onChange={handleFieldChange}
                  error={Boolean(formErrors.password)}
                  helperText={formErrors.password}
                  required
                  fullWidth
                />
              )}
              <TextField
                select
                label="Role"
                name="role"
                value={form.role}
                onChange={handleFieldChange}
                InputLabelProps={{ shrink: true }}
                SelectProps={{ native: true }}
                error={Boolean(formErrors.role)}
                helperText={formErrors.role}
                required
                fullWidth
              >
                <option value="">Select role</option>
                {roles.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </TextField>
              <FormControlLabel
                control={<Switch checked={form.enabled} onChange={handleEnabledChange} />}
                label="Enabled"
              />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDialogOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" variant="contained" disabled={saving}>
              {saving ? 'Saving...' : 'Save user'}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete user account"
        description={`Delete "${deleteTarget?.username ?? 'this user account'}"? This action cannot be undone.`}
        loading={deleting}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </>
  );
}
