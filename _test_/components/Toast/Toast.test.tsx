import { render, screen, act } from '@testing-library/react';
import toast from 'react-hot-toast';
import { AppToaster } from '../../../src/components/Toast';

describe('AppToaster', () => {
  it('renders toasts', async () => {
    render(<AppToaster />);
    act(() => { toast.success('Saved!'); });
    expect(await screen.findByText('Saved!')).toBeInTheDocument();
  });
});
