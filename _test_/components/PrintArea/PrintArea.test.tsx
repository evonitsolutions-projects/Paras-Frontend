import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PrintArea } from '../../../src/components/PrintArea';

const print = vi.fn();
vi.mock('react-to-print', () => ({ useReactToPrint: () => print }));

describe('PrintArea', () => {
  it('renders children and a print button that triggers print', async () => {
    render(<PrintArea title="Bill"><p>content</p></PrintArea>);
    expect(screen.getByText('content')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /print/i }));
    expect(print).toHaveBeenCalled();
  });
  it('print button has no-print class', () => {
    render(<PrintArea><p>c</p></PrintArea>);
    expect(screen.getByRole('button', { name: /print/i }).closest('.no-print')).not.toBeNull();
  });
});
