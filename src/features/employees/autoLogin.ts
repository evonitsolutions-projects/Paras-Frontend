import type { LoginRole } from '../../types/hr';

/**
 * Departments and positions are free text, so the login role is read from the name: "DRIVER" gives a driver
 * login, anything like "Trip Sheet Assigner" gives an assigner login, "Manager" gives a manager login. The department wins over the position
 * (most drivers sit in another department with position DRIVER).
 */
export function loginRoleFor(departmentName = '', positionName = ''): LoginRole | '' {
  for (const name of [departmentName, positionName]) {
    if (/trip.*assign/i.test(name)) return 'trip_assigner';
    if (/driver/i.test(name)) return 'driver';
    if (/manager/i.test(name)) return 'manager';
  }
  return '';
}
