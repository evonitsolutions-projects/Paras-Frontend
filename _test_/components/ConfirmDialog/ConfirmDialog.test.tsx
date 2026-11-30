import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConfirmDialog, ConfirmProvider, useConfirm } from '../../../src/components/ConfirmDialog';

describe('ConfirmDialog', () => {
  it('renders nothing when closed', () => {
    render(<ConfirmDialog open={false} title="T" onConfirm={() => {}} onCancel={() => {}} />);
    expect(screen.queryByRole('dialog')).toBeNull();
  });
  it('is an accessible modal with confirm/cancel', async () => {
    const onConfirm = vi.fn(), onCancel = vi.fn();
    render(<ConfirmDialog open title="Delete?" message="Sure?" confirmLabel="Yes" onConfirm={onConfirm} onCancel={onCancel} />);
    const d = screen.getByRole('dialog', { name: 'Delete?' });
    expect(d).toHaveAttribute('aria-modal', 'true');
    expect(d).toHaveAccessibleDescription('Sure?');
    await userEvent.click(screen.getByRole('button', { name: 'Yes' }));
    expect(onConfirm).toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalled();
  });
  it('Esc cancels', async () => {
    const onCancel = vi.fn();
    render(<ConfirmDialog open title="T" onConfirm={() => {}} onCancel={onCancel} />);
    await userEvent.keyboard('{Escape}');
    expect(onCancel).toHaveBeenCalled();
  });
  it('focuses cancel initially and traps Tab', async () => {
    render(<ConfirmDialog open title="T" onConfirm={() => {}} onCancel={() => {}} />);
    const cancel = screen.getByRole('button', { name: 'Cancel' });
    const ok = screen.getByRole('button', { name: 'Confirm' });
    expect(cancel).toHaveFocus();
    await userEvent.tab();
    expect(ok).toHaveFocus();
    await userEvent.tab();
    expect(cancel).toHaveFocus();
    await userEvent.tab({ shift: true });
    expect(ok).toHaveFocus();
  });
  it('danger variant styles confirm button', () => {
    render(<ConfirmDialog open danger title="T" onConfirm={() => {}} onCancel={() => {}} />);
    expect(screen.getByRole('button', { name: 'Confirm' })).toHaveClass('btn--danger');
  });
  it('restores focus on close', async () => {
    const { rerender } = render(<><button>opener</button><ConfirmDialog open={false} title="T" onConfirm={() => {}} onCancel={() => {}} /></>);
    screen.getByText('opener').focus();
    rerender(<><button>opener</button><ConfirmDialog open title="T" onConfirm={() => {}} onCancel={() => {}} /></>);
    rerender(<><button>opener</button><ConfirmDialog open={false} title="T" onConfirm={() => {}} onCancel={() => {}} /></>);
    expect(screen.getByText('opener')).toHaveFocus();
  });
});

describe('useConfirm', () => {
  function Host({ onResult }: { onResult: (v: boolean) => void }) {
    const confirm = useConfirm();
    return <button onClick={async () => onResult(await confirm({ title: 'Cancel parcel?', danger: true }))}>go</button>;
  }
  it('resolves true on confirm', async () => {
    const onResult = vi.fn();
    render(<ConfirmProvider><Host onResult={onResult} /></ConfirmProvider>);
    await userEvent.click(screen.getByText('go'));
    await userEvent.click(screen.getByRole('button', { name: 'Confirm' }));
    expect(onResult).toHaveBeenCalledWith(true);
    expect(screen.queryByRole('dialog')).toBeNull();
  });
  it('resolves false on cancel', async () => {
    const onResult = vi.fn();
    render(<ConfirmProvider><Host onResult={onResult} /></ConfirmProvider>);
    await userEvent.click(screen.getByText('go'));
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onResult).toHaveBeenCalledWith(false);
  });
  it('throws outside provider', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const swallow = (e: ErrorEvent) => e.preventDefault();
    window.addEventListener('error', swallow);
    expect(() => render(<Host onResult={() => {}} />)).toThrow(/ConfirmProvider/);
    window.removeEventListener('error', swallow);
    spy.mockRestore();
  });
});
