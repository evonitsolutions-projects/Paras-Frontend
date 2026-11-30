import type { CustomerInput } from '../../../types/masters';
import { formText } from '../../masters/components';

export const readMember = (form: HTMLFormElement): CustomerInput => ({
  name: formText(form, 'cust_name'),
  phone: formText(form, 'cust_phone'),
  phone1: formText(form, 'cust_phone1'),
  email: formText(form, 'email'),
  landmark: formText(form, 'cust_landmark'),
  city: formText(form, 'cust_city'),
});
