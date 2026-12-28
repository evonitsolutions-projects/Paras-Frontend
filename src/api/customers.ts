import type { Customer, CustomerInput } from '../types/masters';
import { crudApi, num, stampOf, str, type Raw } from './crud';

export const toCustomer = (raw: unknown): Customer => {
  const r = raw as Raw;
  return {
    id: num(r.id), name: str(r.name), phone: str(r.phone), phone1: str(r.phone1), email: str(r.email),
    landmark: str(r.landmark), city: str(r.city), state: str(r.state), pincode: str(r.pincode), ...stampOf(r),
  };
};

/** Customers ("members", table add_customer): /api/members. Deleting one also drops its group memberships (backend). */
export const customersApi = crudApi<Customer, CustomerInput>('/members', { map: toCustomer });
