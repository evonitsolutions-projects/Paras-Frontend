import { Boxes, Gauge, IdCard, Printer, Truck, Users, type LucideIcon } from 'lucide-react';

export interface MenuLink {
  label: string;
  to: string;
}

export interface MenuLinkTop extends MenuLink {
  icon: LucideIcon;
}

export interface MenuGroup {
  label: string;
  icon: LucideIcon;
  items: MenuLink[];
}

export type MenuEntry = MenuLinkTop | MenuGroup;

export const isGroup = (e: MenuEntry): e is MenuGroup => 'items' in e;

/** Mirrors the legacy side_nav.php: 7 entries, in order. */
export const menuConfig: MenuEntry[] = [
  { label: 'Dashboard', to: '/', icon: Gauge },
  {
    label: 'Daily Book', icon: Boxes,
    items: [
      { label: 'Add New Parcel', to: '/parcels/new' },
      { label: 'Day Book', to: '/parcels' },
      { label: 'Tripsheets', to: '/tripsheets' },
      { label: 'Add Member', to: '/members' },
      { label: 'Add Material', to: '/materials' },
    ],
  },
  {
    label: 'Vehicle Management', icon: Truck,
    items: [
      { label: 'Add Vehicle', to: '/vehicles/new' },
      { label: 'View Vehicle', to: '/vehicles' },
    ],
  },
  {
    label: 'Staff Management', icon: Users,
    items: [
      { label: 'Add/View Employee', to: '/employees' },
      { label: 'Add/View Attendance', to: '/attendance' },
      { label: 'Add/View Department', to: '/departments' },
      { label: 'Add/View Position', to: '/positions' },
    ],
  },
  {
    label: 'Salary', icon: Boxes,
    items: [
      { label: 'Give Salary', to: '/salary/new' },
      { label: 'Advance Payment', to: '/salary/advance' },
      { label: 'View Salary Details', to: '/salary/details' },
    ],
  },
  {
    label: 'CRM', icon: IdCard,
    items: [
      { label: 'Add Customer In Group', to: '/groups/members' },
      { label: 'Create Group', to: '/groups' },
      { label: 'Send Messages', to: '/sms/send' },
      { label: 'Sent Messages', to: '/sms/sent' },
    ],
  },
  {
    label: 'Report', icon: Printer,
    items: [
      { label: 'Day Book', to: '/reports/daybook' },
      { label: 'Tripsheets', to: '/reports/tripsheets' },
      { label: 'Individual Parcel Report', to: '/reports/individual' },
      { label: 'Destination Report', to: '/reports/destination' },
      { label: 'New Destination Report', to: '/reports/destination-new' },
      { label: 'cross Report', to: '/reports/cross' },
    ],
  },
];

export function flattenMenu(config: MenuEntry[]): MenuLink[] {
  return config.flatMap((e) => (isGroup(e) ? e.items : [e]));
}
