import { createCrudService, asNumber } from './crudService';

export function toEmployeeRequestDto(employee) {
  return {
    name: employee.name?.trim(),
    projectId: asNumber(employee.projectId),
  };
}

export const employeesService = createCrudService('/employees', toEmployeeRequestDto);
