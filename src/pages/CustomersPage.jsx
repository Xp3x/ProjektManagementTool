import ResourceCrudPage from './ResourceCrudPage';
import { customersService } from '../services/customersService';

const fields = [{ name: 'name', label: 'Name', required: true }];

const columns = [
  { key: 'id', label: 'ID' },
  { key: 'name', label: 'Name' },
  { key: 'projectName', label: 'Project' },
];

export default function CustomersPage() {
  return (
    <ResourceCrudPage
      title="Customers"
      service={customersService}
      fields={fields}
      columns={columns}
    />
  );
}
