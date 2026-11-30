import { render, screen, fireEvent } from '@testing-library/react';
import { DateRange } from '../../../src/components/DateRange';

describe('DateRange', () => {
  it('renders labelled inputs with values', () => {
    render(<DateRange from="2025-01-01" to="2025-01-31" onChange={() => {}} />);
    expect(screen.getByLabelText('From')).toHaveValue('2025-01-01');
    expect(screen.getByLabelText('To')).toHaveValue('2025-01-31');
  });
  it('calls onChange with new values', () => {
    const onChange = vi.fn();
    render(<DateRange from="2025-01-01" to="2025-01-31" onChange={onChange} />);
    fireEvent.change(screen.getByLabelText('To'), { target: { value: '2025-02-10' } });
    expect(onChange).toHaveBeenCalledWith({ from: '2025-01-01', to: '2025-02-10' });
  });
  it('shows error and marks invalid when from > to', () => {
    render(<DateRange from="2025-03-01" to="2025-01-31" onChange={() => {}} />);
    expect(screen.getByRole('alert')).toHaveTextContent(/from.*before|on or before/i);
    expect(screen.getByLabelText('From')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText('To')).toHaveAttribute('aria-invalid', 'true');
  });
  it('no error when equal or empty', () => {
    const { rerender } = render(<DateRange from="2025-01-01" to="2025-01-01" onChange={() => {}} />);
    expect(screen.queryByRole('alert')).toBeNull();
    rerender(<DateRange from="" to="" onChange={() => {}} />);
    expect(screen.queryByRole('alert')).toBeNull();
  });
  it('reports validity through onValidityChange-free helper', async () => {
    const { isValidRange } = await import('../../../src/components/DateRange');
    expect(isValidRange('2025-01-02', '2025-01-01')).toBe(false);
    expect(isValidRange('2025-01-01', '2025-01-01')).toBe(true);
    expect(isValidRange('', '2025-01-01')).toBe(true);
  });
});
