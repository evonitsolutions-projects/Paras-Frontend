/** Legacy add_customer row. `state` and `pincode` exist in the legacy table but are always saved empty. */
export interface Customer {
  id: number;
  name: string;
  phone: string;
  phone1: string;
  email: string;
  landmark: string;
  city: string;
  state: string;
  pincode: string;
}
export type CustomerInput = Pick<Customer, 'name' | 'phone' | 'phone1' | 'email' | 'landmark' | 'city'>;

export interface Material { id: number; name: string }
export type MaterialInput = Omit<Material, 'id'>;

export interface Department { id: number; name: string }
export type DepartmentInput = Omit<Department, 'id'>;

export interface Position { id: number; name: string; perDaySalary: number }
export type PositionInput = Omit<Position, 'id'>;

/** `date` is the creation date (YYYY-MM-DD). */
export interface Group { id: number; name: string; description: string; date: string }
export type GroupInput = Pick<Group, 'name' | 'description'>;

/** A customer placed in a group (clean join table; the legacy one is parcel based and broken). */
export interface GroupMember { groupId: number; customerId: number }

/** Legacy `city` row (the parcel form's place list). */
export interface City { id: number; name: string }
export type CityInput = Omit<City, 'id'>;
