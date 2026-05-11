import { createCrudService } from './crudService';

export function toProjectleadRequestDto(projectlead) {
  return {
    name: projectlead.name?.trim(),
  };
}

export const projectLeadsService = createCrudService('/projectleads', toProjectleadRequestDto);
