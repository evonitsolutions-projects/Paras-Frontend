import { employeeSchema, employeeUpdateSchema } from '../../../src/features/employees/schema';

const valid = {
  fname: ' Asha ', lname: 'Shah', address: 'Surat', email: '', dob: '1990-04-05', contactNumber: '',
  joinDate: '2026-01-05', monthlySalary: '15000', departmentId: '1', positionId: '2',
};

describe('employeeSchema (add_employee)', () => {
  it('coerces and trims valid input; email and contact are optional', () => {
    expect(employeeSchema.parse(valid)).toMatchObject({ fname: 'Asha', departmentId: 1, positionId: 2, monthlySalary: 15000, email: '', dob: '1990-04-05', contactNumber: '' });
  });
  it('requires first name, last name, address, DOB (NOT NULL column, the API rejects a blank one), joining date, monthly salary, department and position', () => {
    const r = employeeSchema.safeParse({ ...valid, fname: '', lname: '', address: '', dob: '', joinDate: '', monthlySalary: '', departmentId: '', positionId: '' });
    expect(r.success).toBe(false);
    const paths = r.success ? [] : r.error.issues.map((i) => String(i.path[0]));
    expect(paths).toEqual(expect.arrayContaining(['fname', 'lname', 'address', 'dob', 'joinDate', 'monthlySalary', 'departmentId', 'positionId']));
  });
  it('contact must be 10 digits when given; email must be an email when given', () => {
    expect(employeeSchema.safeParse({ ...valid, contactNumber: '12345' }).success).toBe(false);
    expect(employeeSchema.safeParse({ ...valid, contactNumber: '9876543210' }).success).toBe(true);
    expect(employeeSchema.safeParse({ ...valid, email: 'nope' }).success).toBe(false);
  });
  it('has no licence number, PAN number or status fields', () => {
    expect(Object.keys(employeeSchema.shape).sort()).toEqual(
      ['address', 'contactNumber', 'departmentId', 'dob', 'email', 'fname', 'joinDate', 'lname', 'loginPassword', 'loginRole', 'loginUsername', 'monthlySalary', 'positionId'],
    );
  });
});

describe('employeeUpdateSchema (update_emp)', () => {
  it('additionally requires email and contact number (and DOB, like add)', () => {
    const r = employeeUpdateSchema.safeParse({ ...valid, dob: '' });
    const paths = r.success ? [] : r.error.issues.map((i) => String(i.path[0]));
    expect(paths).toEqual(expect.arrayContaining(['email', 'dob', 'contactNumber']));
    expect(employeeUpdateSchema.safeParse({ ...valid, email: 'a@b.co', dob: '1990-01-01', contactNumber: '9876543210' }).success).toBe(true);
  });
});
