import { Card, CardContent, Stack, Typography } from '@mui/material';

export default function StatCard({ label, value, helper, icon }) {
  return (
    <Card>
      <CardContent>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={2}>
          <div>
            <Typography variant="body2" color="text.secondary">
              {label}
            </Typography>
            <Typography variant="h5" sx={{ mt: 0.5 }}>
              {value}
            </Typography>
            {helper && (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                {helper}
              </Typography>
            )}
          </div>
          {icon}
        </Stack>
      </CardContent>
    </Card>
  );
}
