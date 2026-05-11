import ResourceCrudPage from './ResourceCrudPage';
import { projectLeadsService } from '../services/projectLeadsService';

const fields = [{ name: 'name', label: 'Name', required: true }];

const columns = [
  { key: 'id', label: 'ID' },
  { key: 'name', label: 'Name' },
  { key: 'projectName', label: 'Project' },
];

export default function ProjectLeadsPage() {
  return (
    <ResourceCrudPage
      title="Projectleads"
      subtitle="Project leads send ProjectleadRequestDto { name }; project fields are response-only."
      service={projectLeadsService}
      fields={fields}
      columns={columns}
    />
  );
}
