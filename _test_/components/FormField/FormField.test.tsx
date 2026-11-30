import { render, screen } from '@testing-library/react';
import { FormField } from '../../../src/components/FormField';
import { Input, Select, Textarea } from '../../../src/components/FormField';

describe('FormField', () => {
  it('wires label, hint and error to child input', () => {
    render(
      <FormField label="Name" hint="Full name" error="Required" required>
        <Input />
      </FormField>,
    );
    const input = screen.getByLabelText(/Name/);
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toBeRequired();
    const desc = input.getAttribute('aria-describedby') ?? '';
    expect(document.getElementById(desc.split(' ')[0])).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Required');
    expect(screen.getByText('Full name')).toBeInTheDocument();
  });
  it('no error: not invalid, no alert', () => {
    render(<FormField label="Name"><Input /></FormField>);
    const input = screen.getByLabelText('Name');
    expect(input).not.toHaveAttribute('aria-invalid', 'true');
    expect(screen.queryByRole('alert')).toBeNull();
  });
  it('supports render prop', () => {
    render(<FormField label="City">{(p) => <input {...p} data-x="1" />}</FormField>);
    expect(screen.getByLabelText('City')).toHaveAttribute('data-x', '1');
  });
  it('uses provided id', () => {
    render(<FormField label="Z" id="zed"><Input /></FormField>);
    expect(screen.getByLabelText('Z')).toHaveAttribute('id', 'zed');
  });
  it('works with Select and Textarea', () => {
    render(
      <>
        <FormField label="S"><Select><option>a</option></Select></FormField>
        <FormField label="T"><Textarea /></FormField>
      </>,
    );
    expect(screen.getByLabelText('S').tagName).toBe('SELECT');
    expect(screen.getByLabelText('T').tagName).toBe('TEXTAREA');
  });
});
