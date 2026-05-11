import { useCallback, useEffect, useState } from 'react';
import { Alert, Box, Card, CardContent, CircularProgress, Grid, LinearProgress, Stack, Typography } from '@mui/material';
import PageHeader from '../components/PageHeader';
import { useAuth } from '../hooks/useAuth';
import { getProjects } from '../services/projectsService';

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

export default function DashboardPage() {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [error, setError] = useState('');

  const loadProjects = useCallback(async () => {
    setLoadingProjects(true);
    setError('');

    try {
      const data = await getProjects();
      setProjects(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingProjects(false);
    }
  }, []);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  return (
    <>
      <PageHeader title="Dashboard" subtitle="Project management overview." />
      <Grid container spacing={2.5}>
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6">Signed in</Typography>
              <Typography color="text.secondary" sx={{ mt: 1 }}>
                {user?.username} - {user?.role}
              </Typography>
              <Typography color="text.secondary" sx={{ mt: 1 }}>
                Status: {user?.enabled ? 'Enabled' : 'Unknown'}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={6}>
          <Alert severity="info">
            Navigation is filtered by role in the frontend. Real access control must be enforced by the backend.
          </Alert>
        </Grid>
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 2 }}>
                Project progress
              </Typography>
              {error && (
                <Alert severity="error" sx={{ mb: 2, whiteSpace: 'pre-line' }}>
                  {error}
                </Alert>
              )}
              {loadingProjects ? (
                <Box sx={{ py: 4, display: 'grid', placeItems: 'center' }}>
                  <CircularProgress />
                </Box>
              ) : projects.length === 0 ? (
                <Typography color="text.secondary">No projects available.</Typography>
              ) : (
                <Stack spacing={2}>
                  {projects.map((project) => {
                    const { totalTasks, doneTasks, progressPercent } = getProjectProgress(project);

                    return (
                      <Box key={project.id}>
                        <Stack
                          direction={{ xs: 'column', sm: 'row' }}
                          justifyContent="space-between"
                          spacing={0.75}
                          sx={{ mb: 0.75 }}
                        >
                          <Typography fontWeight={700}>{project.name}</Typography>
                          <Typography variant="body2" color="text.secondary">
                            {doneTasks} / {totalTasks} Aufgaben erledigt - {progressPercent}%
                          </Typography>
                        </Stack>
                        <LinearProgress variant="determinate" value={progressPercent} />
                      </Box>
                    );
                  })}
                </Stack>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </>
  );
}
