import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AsyncSelect, type Option } from '../../../src/components/AsyncSelect';

const all: Option[] = [
  { value: 1, label: 'Surat' },
  { value: 2, label: 'Mumbai' },
  { value: 3, label: 'Sural' },
];
const load = (q: string) => Promise.resolve(all.filter((o) => o.label.toLowerCase().includes(q.toLowerCase())));

describe('AsyncSelect', () => {
  it('has combobox role and aria wiring', () => {
    render(<AsyncSelect aria-label="City" loadOptions={load} onChange={() => {}} />);
    const cb = screen.getByRole('combobox', { name: 'City' });
    expect(cb).toHaveAttribute('aria-expanded', 'false');
    expect(cb).toHaveAttribute('aria-autocomplete', 'list');
  });
  it('loads options on typing (debounced) and selects by click', async () => {
    const onChange = vi.fn();
    const loadOptions = vi.fn(load);
    render(<AsyncSelect aria-label="City" loadOptions={loadOptions} onChange={onChange} debounceMs={100} />);
    await userEvent.type(screen.getByRole('combobox'), 'su');
    // Wait for the final query first: 's' alone already matches two options.
    await waitFor(() => expect(loadOptions).toHaveBeenLastCalledWith('su'));
    await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(2));
    expect(loadOptions.mock.calls.length).toBeLessThan(3);
    await userEvent.click(screen.getByRole('option', { name: 'Surat' }));
    expect(onChange).toHaveBeenCalledWith(all[0]);
    expect(screen.getByRole('combobox')).toHaveValue('Surat');
    expect(screen.queryByRole('listbox')).toBeNull();
  });
  it('keyboard nav: arrows, enter, escape', async () => {
    const onChange = vi.fn();
    render(<AsyncSelect aria-label="City" loadOptions={load} onChange={onChange} debounceMs={0} />);
    const cb = screen.getByRole('combobox');
    await userEvent.click(cb);
    await screen.findAllByRole('option');
    await userEvent.keyboard('{ArrowDown}');
    expect(cb).toHaveAttribute('aria-activedescendant', screen.getAllByRole('option')[1].id);
    expect(screen.getAllByRole('option')[1]).toHaveAttribute('aria-selected', 'true');
    await userEvent.keyboard('{Enter}');
    expect(onChange).toHaveBeenCalledWith(all[1]);
  });
  it('escape closes list', async () => {
    render(<AsyncSelect aria-label="City" loadOptions={load} onChange={() => {}} debounceMs={0} />);
    await userEvent.click(screen.getByRole('combobox'));
    await screen.findByRole('listbox');
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('listbox')).toBeNull();
  });
  it('shows no results message', async () => {
    render(<AsyncSelect aria-label="City" loadOptions={load} onChange={() => {}} debounceMs={0} />);
    await userEvent.type(screen.getByRole('combobox'), 'zzz');
    expect(await screen.findByText(/no results/i)).toBeInTheDocument();
  });
  it('shows initial value label', () => {
    render(<AsyncSelect aria-label="City" loadOptions={load} onChange={() => {}} value={all[1]} />);
    expect(screen.getByRole('combobox')).toHaveValue('Mumbai');
  });
  it('ignores stale responses', async () => {
    const resolvers: Record<string, (o: Option[]) => void> = {};
    const slow = (q: string) => new Promise<Option[]>((r) => { resolvers[q] = r; });
    render(<AsyncSelect aria-label="City" loadOptions={slow} onChange={() => {}} debounceMs={0} />);
    const cb = screen.getByRole('combobox');
    await userEvent.type(cb, 'a');
    await waitFor(() => expect(resolvers['a']).toBeDefined());
    await userEvent.type(cb, 'b');
    await waitFor(() => expect(resolvers['ab']).toBeDefined());
    resolvers['ab']([{ value: 9, label: 'new' }]);
    resolvers['a']([{ value: 8, label: 'stale' }]);
    expect(await screen.findByRole('option', { name: 'new' })).toBeInTheDocument();
    expect(screen.queryByText('stale')).toBeNull();
  });
  it('passes invalid state', () => {
    render(<AsyncSelect aria-label="City" loadOptions={load} onChange={() => {}} aria-invalid />);
    expect(screen.getByRole('combobox')).toHaveAttribute('aria-invalid', 'true');
  });
});
