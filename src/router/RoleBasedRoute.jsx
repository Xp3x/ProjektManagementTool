import { Alert, Box, Card, CardContent, Typography } from '@mui/material';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export default function RoleBasedRoute({ allowedRoles }) {
  const { isAuthenticated, user } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    return (
      <Box sx={{ p: 3 }}>
        <Card>
          <CardContent>
            <Typography variant="h5" sx={{ mb: 2 }}>
              Access denied
            </Typography>
            <Alert severity="warning">
              Your current role is not allowed to view this page.
            </Alert>
          </CardContent>
        </Card>
      </Box>
    );
  }

  return <Outlet />;
}
