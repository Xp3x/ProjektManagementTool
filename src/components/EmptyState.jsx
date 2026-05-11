import { Box, Button, Typography } from '@mui/material';

export default function EmptyState({ title, description, actionLabel, onAction }) {
  return (
    <Box sx={{ py: 7, textAlign: 'center' }}>
      <Typography variant="h6">{title}</Typography>
      <Typography color="text.secondary" sx={{ mt: 1, mb: 3 }}>
        {description}
      </Typography>
      {actionLabel && (
        <Button variant="contained" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </Box>
  );
}
