import { FormField, Input } from '../../../components/FormField';
import type { Position } from '../../../types/masters';
import { formText } from '../../masters/components';

/** The two legacy position inputs (both required). Per day salary stays a text input, as in the legacy form. */
export function PositionFields({ defaults }: { defaults?: Position }) {
  return (
    <>
      <FormField label="Position Name" required><Input name="position_name" placeholder="Ex. Driver,Manager etc" defaultValue={defaults?.name ?? ''} /></FormField>
      <FormField label="Per Day Salary" required>
        <Input name="per_day_salary" type="text" inputMode="decimal" pattern="[0-9]+(\.[0-9]+)?" placeholder="Ex.500" defaultValue={defaults ? String(defaults.perDaySalary) : ''} />
      </FormField>
    </>
  );
}

export const readPosition = (form: HTMLFormElement) => ({
  name: formText(form, 'position_name'),
  perDaySalary: Number(formText(form, 'per_day_salary')),
});
