import { z } from 'zod';
import { parseYmd } from '../../utils/dates';

const id = (message: string) => z.coerce.number().int().refine((n) => n > 0, message);
const text = (message: string) => z.string().trim().min(1, message);
const optionalEmail = z.string().trim().refine((v) => v === '' || z.email().safeParse(v).success, 'Enter a valid email');
const optionalContact = z.string().trim().regex(/^(\d{10})?$/, 'Enter a 10-digit number');

/**
 * add_employee: Email and Contact Number are optional. DOB is required: employee.dob is a NOT NULL date column and
 * the API rejects a blank one (the PHP form left it optional and the insert then failed).
 */
const fields = z.object({
  fname: text('First name is required'),
  lname: text('Last name is required'),
  address: text('Address is required'),
  email: optionalEmail,
  dob: z.string().refine((v) => parseYmd(v) !== null, 'Date of birth is required'),
  contactNumber: optionalContact,
  joinDate: z.string().refine((v) => parseYmd(v) !== null, 'Joining date is required'),
  // A string from the input, or the number the update form is prefilled with when the field is left untouched.
  monthlySalary: z.coerce.string().trim().min(1, 'Monthly salary is required').transform(Number).refine((n) => Number.isFinite(n) && n >= 0, 'Enter a valid salary'),
  departmentId: id('Select a department'),
  positionId: id('Select a position'),
  /** App login password (drivers, trip assigners). The username is the email. */
  loginPassword: z.string().refine((v) => v === '' || (v.length >= 8 && v.length <= 72), 'Password must be 8 to 72 characters').default(''),
});

export const employeeSchema = fields;

/** update_emp: Email and Contact Number become required too. */
export const employeeUpdateSchema = fields.extend({
  email: z.string().trim().pipe(z.email('Email is required')),
  contactNumber: z.string().trim().regex(/^\d{10}$/, 'Contact number must be 10 digits'),
});

export type EmployeeForm = z.infer<typeof employeeSchema>;
