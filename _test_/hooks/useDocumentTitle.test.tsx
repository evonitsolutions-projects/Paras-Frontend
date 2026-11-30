import { render } from '@testing-library/react';
import { useDocumentTitle } from '../../src/hooks/useDocumentTitle';
import { routeTitle } from '../../src/utils/routeTitles';

function Probe({ title }: { title: string }) {
  useDocumentTitle(title);
  return null;
}

describe('useDocumentTitle', () => {
  it('sets and updates the title with the app suffix', () => {
    const { rerender } = render(<Probe title="Parcels" />);
    expect(document.title).toBe('Parcels | Paras Roadlines');
    rerender(<Probe title="Vehicles" />);
    expect(document.title).toBe('Vehicles | Paras Roadlines');
  });
  it('restores the previous title on unmount', () => {
    document.title = 'Before';
    const { unmount } = render(<Probe title="X" />);
    unmount();
    expect(document.title).toBe('Before');
  });
});

describe('routeTitle', () => {
  it.each([
    ['/', 'Dashboard'],
    ['/parcels', 'Parcel List'],
    ['/parcels/new', 'Add Parcel'],
    ['/parcels/12/edit', 'Update Parcel Details'],
    ['/parcels/12/print', 'Print Parcel'],
    ['/vehicles/expiry', 'Expiry Details List'],
    ['/vehicles/3/edit', 'Update Vehicle'],
    ['/tripsheets/vehicle/3', 'View Tripsheets'],
    ['/tripsheets/print', 'Print Tripsheet'],
    ['/groups/members', 'Add Member in Group'],
    ['/groups/2/edit', 'Update Group'],
    ['/members/3/edit', 'Update Member Details'],
    ['/reports/daybook', 'Day Book'],
    ['/salary/advance', 'Advance Payment List'],
    ['/attendance/3', 'Employee Attendence'],
    ['/employees/3/edit', 'Update Employee Details'],
    ['/nope', 'Page not found'],
  ])('%s -> %s', (path, title) => expect(routeTitle(path)).toBe(title));
  it('ignores a trailing slash', () => expect(routeTitle('/parcels/')).toBe('Parcel List'));
});
