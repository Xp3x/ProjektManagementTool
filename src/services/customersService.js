import { createCrudService } from './crudService';

export function toCustomerRequestDto(customer) {
  return {
    name: customer.name?.trim(),
  };
}

export const customersService = createCrudService('/customers', toCustomerRequestDto);
