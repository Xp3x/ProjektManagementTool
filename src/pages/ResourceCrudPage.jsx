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

function buildInitialForm(fields) {
  return fields.reduce((form, field) => ({ ...form, [field.name]: field.defaultValue ?? '' }), {});
}

function validateForm(form, fields) {
  return fields.reduce((errors, field) => {
    if (field.required && String(form[field.name] ?? '').trim() === '') {
      return { ...errors, [field.name]: `${field.label} is required` };
    }

    return errors;
  }, {});
}

export default function ResourceCrudPage({
  title,
  subtitle,
  service,
  columns,
  fields,
  loadOptions,
  optionLabels = {},
}) {
  const initialForm = useMemo(() => buildInitialForm(fields), [fields]);
  const [rows, setRows] = useState([]);
  const [options, setOptions] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRow, setEditingRow] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [formErrors, setFormErrors] = useState({});
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const [nextRows, nextOptions] = await Promise.all([
        service.getAll(),
        loadOptions ? loadOptions() : Promise.resolve({}),
      ]);

      setRows(Array.isArray(nextRows) ? nextRows : []);
      setOptions(nextOptions ?? {});
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [loadOptions, service]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreateDialog = () => {
    setEditingRow(null);
    setForm(initialForm);
    setFormErrors({});
    setError('');
    setDialogOpen(true);
  };

  const openEditDialog = (row) => {
    setEditingRow(row);
    setForm(
      fields.reduce(
        (nextForm, field) => ({
          ...nextForm,
          [field.name]: row[field.name] ?? field.defaultValue ?? '',
        }),
        {},
      ),
    );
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
    const errors = validateForm(form, fields);
    setFormErrors(errors);

    if (Object.keys(errors).length > 0) {
      return;
    }

    setSaving(true);
    setError('');

    try {
      const saved = editingRow
        ? await service.update(editingRow.id, form)
        : await service.create(form);

      setRows((current) =>
        editingRow ? current.map((row) => (row.id === editingRow.id ? saved : row)) : [...current, saved],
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
      await service.remove(deleteTarget.id);
      setRows((current) => current.filter((row) => row.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setDeleting(false);
    }
  };

  const renderField = (field) => {
    if (field.type === 'select') {
      const items = options[field.optionsKey] ?? [];

      return (
        <TextField
          key={field.name}
          select
          label={field.label}
          name={field.name}
          value={form[field.name]}
          onChange={handleFieldChange}
          InputLabelProps={{ shrink: true }}
          SelectProps={{ native: true }}
          error={Boolean(formErrors[field.name])}
          helperText={formErrors[field.name] || (items.length === 0 ? field.emptyMessage : '')}
          required={field.required}
          fullWidth
        >
          <option value="">
            {items.length === 0 ? field.emptyOptionLabel ?? `No ${field.label.toLowerCase()} available` : `Select ${field.label.toLowerCase()}`}
          </option>
          {items.map((item) => (
            <option key={item.id} value={item.id}>
              {optionLabels[field.optionsKey]?.(item) ?? item.name}
            </option>
          ))}
        </TextField>
      );
    }

    return (
      <TextField
        key={field.name}
        label={field.label}
        name={field.name}
        value={form[field.name]}
        onChange={handleFieldChange}
        error={Boolean(formErrors[field.name])}
        helperText={formErrors[field.name]}
        required={field.required}
        multiline={field.multiline}
        minRows={field.multiline ? 3 : undefined}
        fullWidth
      />
    );
  };

  return (
    <>
      <PageHeader
        title={title}
        subtitle={subtitle}
        actionLabel={`New ${title.slice(0, -1).toLowerCase()}`}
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
            ) : rows.length === 0 ? (
              <EmptyState
                title={`No ${title.toLowerCase()} yet`}
                description="Create the first record to verify this endpoint."
                actionLabel="Create"
                onAction={openCreateDialog}
              />
            ) : (
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow>
                      {columns.map((column) => (
                        <TableCell key={column.key}>{column.label}</TableCell>
                      ))}
                      <TableCell align="right">Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {rows.map((row) => (
                      <TableRow key={row.id} hover>
                        {columns.map((column) => (
                          <TableCell key={column.key}>
                            {column.render ? column.render(row) : row[column.key] ?? '-'}
                          </TableCell>
                        ))}
                        <TableCell align="right">
                          <Tooltip title="Edit">
                            <IconButton onClick={() => openEditDialog(row)}>
                              <EditIcon />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Delete">
                            <IconButton color="error" onClick={() => setDeleteTarget(row)}>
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
          <DialogTitle>{editingRow ? `Edit ${title.slice(0, -1).toLowerCase()}` : `Create ${title.slice(0, -1).toLowerCase()}`}</DialogTitle>
          <DialogContent>
            <Stack spacing={2.5} sx={{ pt: 1 }}>
              {fields.map(renderField)}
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
        title={`Delete ${title.slice(0, -1).toLowerCase()}`}
        description={`Delete "${deleteTarget?.name ?? 'this record'}"? This action cannot be undone.`}
        loading={deleting}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </>
  );
}
