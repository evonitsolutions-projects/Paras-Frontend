const EXACT: Record<string, string> = {
  '/activity': 'Activity Log',
  '/': 'Dashboard',
  '/parcels': 'Parcel List',
  '/parcels/new': 'Add Parcel',
  '/tripsheets': 'Vehicle Tripsheets',
  '/tripsheets/new': 'Assign Parcels To Vehicle',
  '/tripsheets/print': 'Print Tripsheet',
  '/vehicles': 'Vehical List',
  '/vehicles/new': 'Add Vehicle',
  '/vehicles/expiry': 'Expiry Details List',
  '/employees': 'Employee List',
  '/employees/new': 'Add Employee',
  '/attendance': 'View Attendence',
  '/attendance/new': 'Add Attendance',
  '/departments': 'Add Department',
  '/positions': 'Add Position',
  '/salary/new': 'Give Salary To Employee',
  '/salary/advance': 'Advance Payment List',
  '/salary/advance/new': 'Advance Payment',
  '/salary/details': 'View Salary Details',
  '/members': 'Add Customer',
  '/materials': 'Add Material',
  '/cities': 'Add City',
  '/groups': 'Create Group',
  '/groups/members': 'Add Member in Group',
  '/sms/send': 'Send Message',
  '/sms/sent': 'Sent Messages',
  '/sms/sent/all': 'All SMS Numbers',
  '/sms/sent/individual': 'Individual SMS Numbers',
  '/reports/daybook': 'Day Book',
  '/reports/daybook/view': 'View Day Book Report',
  '/reports/daybook/print': 'Print Day Book Report',
  '/reports/tripsheets': 'Tripsheet Report',
  '/reports/individual': 'Individual Parcel Report',
  '/reports/destination': 'Destination Report',
  '/reports/destination-new': 'New Destination Report',
  '/reports/cross': 'Individual cross Report',
};

const PATTERNS: [RegExp, string][] = [
  [/^\/parcels\/[^/]+\/edit$/, 'Update Parcel Details'],
  [/^\/parcels\/[^/]+\/print$/, 'Print Parcel'],
  [/^\/tripsheets\/vehicle\/[^/]+$/, 'View Tripsheets'],
  [/^\/reports\/tripsheets\/[^/]+$/, 'View Tripsheets Report'],
  [/^\/reports\/tripsheets\/[^/]+\/print$/, 'Print Tripsheet Report'],
  [/^\/vehicles\/[^/]+\/edit$/, 'Update Vehicle'],
  [/^\/employees\/[^/]+\/edit$/, 'Update Employee Details'],
  [/^\/attendance\/[^/]+$/, 'Employee Attendence'],
  [/^\/members\/[^/]+\/edit$/, 'Update Member Details'],
  [/^\/groups\/[^/]+\/edit$/, 'Update Group'],
  [/^\/departments\/[^/]+\/edit$/, 'Update Department'],
  [/^\/positions\/[^/]+\/edit$/, 'Update Position'],
];

/** Human title for an app pathname; unknown paths read as the 404 page. */
export function routeTitle(pathname: string): string {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  if (EXACT[path]) return EXACT[path];
  return PATTERNS.find(([re]) => re.test(path))?.[1] ?? 'Page not found';
}
