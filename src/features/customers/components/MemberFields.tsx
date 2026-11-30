import type { Customer } from '../../../types/masters';
import { Input } from '../../../components/FormField';

interface Props { defaults?: Partial<Customer>; phoneRequired?: boolean }

/** The six legacy customer inputs: placeholders only, no labels (each carries an aria-label for screen readers). */
export function MemberFields({ defaults = {}, phoneRequired = false }: Props) {
  return (
    <div className="master-form__grid">
      <div className="field"><Input name="cust_name" aria-label="Full Name" placeholder="Full Name" required defaultValue={defaults.name ?? ''} /></div>
      <div className="field"><Input name="cust_phone" aria-label="Phone number" placeholder="Phone number" pattern="[0-9]{10}" maxLength={10} required={phoneRequired} defaultValue={defaults.phone ?? ''} /></div>
      <div className="field"><Input name="cust_phone1" aria-label="Phone number1" placeholder="Phone number1" pattern="[0-9]{10}" maxLength={10} defaultValue={defaults.phone1 ?? ''} /></div>
      <div className="field"><Input name="email" type="email" aria-label="Email" placeholder="Email" defaultValue={defaults.email ?? ''} /></div>
      <div className="field"><Input name="cust_landmark" aria-label="Landmark" placeholder="Landmark" required defaultValue={defaults.landmark ?? ''} /></div>
      <div className="field"><Input name="cust_city" aria-label="City" placeholder="City" defaultValue={defaults.city ?? ''} /></div>
    </div>
  );
}
