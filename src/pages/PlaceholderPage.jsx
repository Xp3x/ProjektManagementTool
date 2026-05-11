import { Card, CardContent, Typography } from '@mui/material';
import PageHeader from '../components/PageHeader';

export default function PlaceholderPage({ title }) {
  return (
    <>
      <PageHeader title={title} subtitle="Ready for the same CRUD pattern used by Projects." />
      <Card>
        <CardContent>
          <Typography color="text.secondary">
            This page is routed and placed in the dashboard layout. Add its service and table/form
            implementation when the backend DTO fields are finalized.
          </Typography>
        </CardContent>
      </Card>
    </>
  );
}
