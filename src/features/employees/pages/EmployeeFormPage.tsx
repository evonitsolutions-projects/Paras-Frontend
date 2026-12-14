import { useEffect, useState, type ChangeEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useForm, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { PageHeader } from '../../../components/PageHeader';
import { Card } from '../../../components/Card';
import { Spinner } from '../../../components/Spinner';
import { EmptyState } from '../../../components/EmptyState';
import { FormField, Input, Select } from '../../../components/FormField';
import { employeesApi } from '../../../api/employees';
import { departmentsApi } from '../../../api/departments';
import { positionsApi } from '../../../api/positions';
import type { Department, Position } from '../../../types/masters';
import { type Employee, type EmployeeFiles, type EmployeeInput } from '../../../types/hr';
import { errorMessage, isApiError } from '../../../api/http';
import { notify } from '../../../utils/notify';
import { firstOversize, oversizeMessage } from '../../../utils/upload';
import { employeeSchema, employeeUpdateSchema, type EmployeeForm } from '../schema';
import { loginRoleFor } from '../autoLogin';
import '../../hr/components/hr.css';

// Blank form values; the select value 0 is the disabled "Select ..." placeholder option.
const BLANK = '' as unknown as number;
const empty: EmployeeForm = {
  fname: '', lname: '', address: '', email: '', dob: '', contactNumber: '', joinDate: '', monthlySalary: BLANK, departmentId: 0, positionId: 0,
  loginPassword: '',
};
/** Names used in the "file too large" messages (the field labels without the colon). */
const FILE_LABELS: Record<keyof EmployeeFiles, string> = { pan: 'PAN CARD', licence: 'License' };

const toForm = (e: Employee): EmployeeForm => ({
  fname: e.fname, lname: e.lname, address: e.address, email: e.email, dob: e.dob, contactNumber: e.contactNumber,
  joinDate: e.joinDate, monthlySalary: e.monthlySalary, departmentId: e.departmentId, positionId: e.positionId,
  loginPassword: '',
});

interface Lookups { departments: Department[]; positions: Position[] }

function EmployeeFormView({ defaultValues, editingId, lookups, login }: { defaultValues: EmployeeForm; editingId?: number; lookups: Lookups; login: Employee['login'] }) {
  const navigate = useNavigate();
  const editing = editingId !== undefined;
  const { register, handleSubmit, reset, setError, watch, formState: { errors, isSubmitting } } = useForm<EmployeeForm>({
    resolver: zodResolver((editing ? employeeUpdateSchema : employeeSchema) as never) as unknown as Resolver<EmployeeForm>,
    defaultValues,
  });
  // App login: decided by the department / position; the username is the email.
  const [departmentId, positionId, email] = watch(['departmentId', 'positionId', 'email']);
  const matched = loginRoleFor(
    lookups.departments.find((d) => d.id === Number(departmentId))?.name,
    lookups.positions.find((p) => p.id === Number(positionId))?.name,
  );
  const moved = Number(departmentId) !== defaultValues.departmentId || Number(positionId) !== defaultValues.positionId;
  // An existing login keeps its role until the department or position is changed.
  const loginRole = login && !moved ? login.role : matched;
  const emailChanged = String(email).trim() !== defaultValues.email;
  const username = login && !emailChanged && !moved ? login.username : String(email).trim();
  const [files, setFiles] = useState<EmployeeFiles>({});
  const pick = (key: keyof EmployeeFiles) => (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setFiles((f) => ({ ...f, [key]: file }));
  };
  const fileError = (key: keyof EmployeeFiles) => oversizeMessage(FILE_LABELS[key], files[key]) ?? undefined;

  const submit = handleSubmit(async (values) => {
    // Checked before sending (the backend answers 413 for a file over its MAX_UPLOAD_MB); the form stays filled.
    const tooBig = editing ? null : firstOversize((['pan', 'licence'] as const).map((k) => [FILE_LABELS[k], files[k]] as const));
    if (tooBig) { notify.error(tooBig); return; }
    const { loginPassword, ...details } = values;
    if (loginRole && loginPassword && !details.email) {
      setError('email', { message: 'Email is required: it is the login username' });
      return;
    }
    // Sent only when a login is created, changed or removed.
    let input: EmployeeInput = details;
    if (loginRole && (loginPassword || (login && (details.email !== defaultValues.email || loginRole !== login.role)))) {
      input = { ...details, loginRole, loginUsername: details.email, ...(loginPassword ? { loginPassword } : {}) };
    } else if (!loginRole && login) {
      input = { ...details, loginRole: '' };
    }
    try {
      if (editing) await employeesApi.update(editingId, input); else await employeesApi.create(input, files);
    } catch (e) {
      // 422: show the backend's field messages next to the fields too.
      if (isApiError(e, 422)) {
        for (const [field, message] of Object.entries(e.fieldErrors)) {
          const target = field === 'loginUsername' ? 'email' : field;
          if (target in defaultValues) setError(target as keyof EmployeeForm, { message });
        }
      }
      notify.error(errorMessage(e, 'Could not save employee'));
      return;
    }
    notify.success(editing ? 'Employee Details Updated Successfully.' : 'Employee Added Successfull..');
    navigate('/employees');
  });

  return (
    <form onSubmit={(e) => void submit(e)} onReset={() => { reset(defaultValues); setFiles({}); }} noValidate aria-label={editing ? 'Update Employee Details' : 'Add Employee'}>
      <Card>
        <div className="form-grid">
          <FormField label="First Name :" required error={errors.fname?.message}><Input autoComplete="off" {...register('fname')} /></FormField>
          <FormField label="Last Name :" required error={errors.lname?.message}><Input autoComplete="off" {...register('lname')} /></FormField>
          <FormField label="Address :" required error={errors.address?.message}><Input autoComplete="off" {...register('address')} /></FormField>
          <FormField label="Email :" required={editing} error={errors.email?.message}><Input type="email" autoComplete="off" {...register('email')} /></FormField>
          <FormField label="DOB :" required error={errors.dob?.message}><Input type="date" {...register('dob')} /></FormField>
          <FormField label="Contact Number :" required={editing} error={errors.contactNumber?.message}>
            <Input inputMode="numeric" maxLength={10} pattern="[0-9]{10}" {...register('contactNumber')} />
          </FormField>
          <FormField label="Joining Date :" required error={errors.joinDate?.message}><Input type="date" {...register('joinDate')} /></FormField>
          <FormField label="Monthly Salary" required error={errors.monthlySalary?.message}><Input type="number" step="any" style={{ textAlign: 'right' }} {...register('monthlySalary')} /></FormField>
          <FormField label="Department :" error={errors.departmentId?.message}>
            <Select {...register('departmentId')}>
              <option value={0} disabled>Select Department</option>
              {lookups.departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </Select>
          </FormField>
          <FormField label="Position" error={errors.positionId?.message}>
            <Select {...register('positionId')}>
              <option value={0} disabled>Select Position</option>
              {lookups.positions.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </Select>
          </FormField>
          {!editing && (
            <>
              {/* Uploaded with the new employee (optional); update_emp has no file inputs, so stored files are kept. */}
              <FormField label="PAN CARD :" error={fileError('pan')}><Input type="file" name="pan" accept=".pdf,.jpg,.jpeg,.png" onChange={pick('pan')} /></FormField>
              <FormField label="License :" error={fileError('licence')}><Input type="file" name="licence" accept=".pdf,.jpg,.jpeg,.png" onChange={pick('licence')} /></FormField>
            </>
          )}
          {loginRole && (
            <FormField label={login ? 'New Password (blank keeps current) :' : 'Login Password :'} error={errors.loginPassword?.message}>
              <Input type="text" autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={72} {...register('loginPassword')} />
            </FormField>
          )}
          {loginRole && (
            <p role="note">
              {username ? `App login username: ${username}` : 'Enter an email: it is the app login username.'}
              {!login && ' Leave the password blank for no login.'}
            </p>
          )}
          {!loginRole && login && <p role="note">The app login ({login.username}) will be removed when you save.</p>}
        </div>
        <div className="form-actions">
          <button type="submit" className="btn btn--primary" disabled={isSubmitting}>Save</button>
          {editing
            ? <Link to="/employees" className="btn btn--danger">Back</Link>
            : <button type="reset" className="btn btn--danger">Clear</button>}
        </div>
      </Card>
    </form>
  );
}

type State = { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; lookups: Lookups; employee?: Employee };

export function EmployeeFormPage() {
  const { id } = useParams();
  const editing = id !== undefined;
  const [state, setState] = useState<State>({ status: 'loading' });

  useEffect(() => {
    let alive = true;
    (async () => {
      const [departments, positions] = await Promise.all([departmentsApi.list(), positionsApi.list()]);
      const employee = id === undefined ? undefined : await employeesApi.get(Number(id));
      return { lookups: { departments, positions }, employee };
    })().then(
      (r) => { if (alive) setState({ status: 'ready', ...r }); },
      (e: unknown) => { if (alive) setState({ status: 'error', message: errorMessage(e, 'Could not load employee') }); },
    );
    return () => { alive = false; };
  }, [id]);

  return (
    <>
      <PageHeader title={editing ? 'Update Employee Details' : 'Add Employee'} />
      {state.status === 'loading' && <Spinner label="Loading employee" />}
      {state.status === 'error' && <div role="alert"><EmptyState title={state.message} /></div>}
      {state.status === 'ready' && (
        <EmployeeFormView lookups={state.lookups} defaultValues={state.employee ? toForm(state.employee) : empty} editingId={state.employee?.id} login={state.employee?.login ?? null} />
      )}
    </>
  );
}
