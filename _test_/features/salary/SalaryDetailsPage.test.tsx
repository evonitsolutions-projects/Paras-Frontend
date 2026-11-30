import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SalaryDetailsPage } from '../../../src/features/salary/pages/SalaryDetailsPage';
import { renderPage } from '../renderPage';
import { api } from '../../helpers/mockApi';
import { SALARIES } from '../../fixtures/hr';

vi.mock('../../../src/utils/notify', () => ({ notify: { success: vi.fn(), error: vi.fn() } }));

const filter = async (from: string, to: string) => {
  fireEvent.change(await screen.findByLabelText('From'), { target: { value: from } });
  fireEvent.change(screen.getByLabelText('To'), { target: { value: to } });
  await userEvent.click(screen.getByRole('button', { name: 'View Report' }));
};

describe('view_salary_details', () => {
  it('shows the heading, the required From/To filter and + Add Salary; no request and no rows before filtering', async () => {
    api.get('/salary', SALARIES);
    renderPage(<SalaryDetailsPage />);
    expect(await screen.findByRole('heading', { level: 1, name: 'View Salary Details' })).toBeInTheDocument();
    expect(screen.getByLabelText('From')).toBeRequired();
    expect(screen.getByLabelText('To')).toBeRequired();
    expect(screen.getByRole('button', { name: 'View Report' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Add Salary/ })).toHaveAttribute('href', '/salary/new');
    const table = screen.getByRole('table');
    expect(within(table).getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['Date', 'Employee No', 'Name', 'Amount']);
    expect(within(table).queryAllByRole('cell').filter((c) => c.getAttribute('colspan') === null)).toHaveLength(0);
    expect(api.calls('get', '/salary')).toHaveLength(0);
  });

  it('lists salary given in the date range (given date, employee no, name, amount) and nothing extra', async () => {
    api.get('/salary', [SALARIES[1]]);
    renderPage(<SalaryDetailsPage />);
    await filter('2026-11-01', '2026-11-30');
    const s = SALARIES[1]!;
    const row = (await screen.findByText(s.employeeName)).closest('tr')!;
    expect(api.last('get', '/salary')?.params).toEqual({ from: '2026-11-01', to: '2026-11-30' });
    const table = screen.getByRole('table');
    expect(within(table).getAllByRole('row')).toHaveLength(2);
    expect(within(row).getAllByRole('cell').map((c) => c.textContent)).toEqual([s.givenDate, String(s.employeeId), s.employeeName, String(s.total)]);
    expect(screen.queryByRole('button', { name: /slip|print/i })).toBeNull();
  });

  it('shows every payment, including several for one employee', async () => {
    api.get('/salary', SALARIES);
    renderPage(<SalaryDetailsPage />);
    await filter('2026-11-01', '2026-11-30');
    expect(await within(screen.getByRole('table')).findAllByText('Ramesh Patel')).toHaveLength(2);
  });

  it('shows the backend error with Retry', async () => {
    api.fail('get', '/salary', 500, 'Database unavailable');
    renderPage(<SalaryDetailsPage />);
    await filter('2026-11-01', '2026-11-30');
    expect(await screen.findByRole('alert')).toHaveTextContent('Database unavailable');
    api.get('/salary', SALARIES);
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await within(screen.getByRole('table')).findAllByText('Ramesh Patel')).toHaveLength(2);
  });
});
