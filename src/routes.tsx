import { Navigate, type RouteObject } from 'react-router-dom';
import { ProtectedRoute } from './auth/ProtectedRoute';
import { RoleGuard } from './auth/RoleGuard';
import { CitiesPage } from './features/cities/pages/CitiesPage';
import { ActivityLogPage } from './features/audit/pages/ActivityLogPage';
import { ReturnedParcelsPage } from './features/returns/pages/ReturnedParcelsPage';
import { AppLayout } from './components/layout/AppLayout';
import { DashboardPage } from './features/dashboard/pages/DashboardPage';
import { LoginPage } from './features/auth/pages/LoginPage';
import { MembersPage } from './features/customers/pages/MembersPage';
import { MemberEditPage } from './features/customers/pages/MemberEditPage';
import { MaterialsPage } from './features/materials/pages/MaterialsPage';
import { DepartmentsPage } from './features/departments/pages/DepartmentsPage';
import { DepartmentEditPage } from './features/departments/pages/DepartmentEditPage';
import { PositionsPage } from './features/positions/pages/PositionsPage';
import { PositionEditPage } from './features/positions/pages/PositionEditPage';
import { GroupsPage } from './features/groups/pages/GroupsPage';
import { GroupEditPage } from './features/groups/pages/GroupEditPage';
import { GroupMembersPage } from './features/groups/pages/GroupMembersPage';
import { ParcelsPage } from './features/parcels/pages/ParcelsPage';
import { ParcelFormPage } from './features/parcels/pages/ParcelFormPage';
import { ParcelPrintPage } from './features/parcels/pages/ParcelPrintPage';
import { VehiclesPage } from './features/vehicles/pages/VehiclesPage';
import { VehicleFormPage } from './features/vehicles/pages/VehicleFormPage';
import { VehicleExpiryPage } from './features/vehicles/pages/VehicleExpiryPage';
import { TripsheetsPage } from './features/tripsheets/pages/TripsheetsPage';
import { TripsheetNewPage } from './features/tripsheets/pages/TripsheetNewPage';
import { TripsheetPrintPage } from './features/tripsheets/pages/TripsheetPrintPage';
import { TripsheetVehiclePage } from './features/tripsheets/pages/TripsheetVehiclePage';
import { EmployeesPage } from './features/employees/pages/EmployeesPage';
import { EmployeeFormPage } from './features/employees/pages/EmployeeFormPage';
import { AttendancePage } from './features/attendance/pages/AttendancePage';
import { AddAttendancePage } from './features/attendance/pages/AddAttendancePage';
import { EmployeeAttendancePage } from './features/attendance/pages/EmployeeAttendancePage';
import { AdvancePage } from './features/advance/pages/AdvancePage';
import { AdvanceNewPage } from './features/advance/pages/AdvanceNewPage';
import { SalaryNewPage } from './features/salary/pages/SalaryNewPage';
import { SalaryDetailsPage } from './features/salary/pages/SalaryDetailsPage';
import { SmsSendPage } from './features/sms/pages/SmsSendPage';
import { SmsSentPage } from './features/sms/pages/SmsSentPage';
import { SmsNumbersPage } from './features/sms/pages/SmsNumbersPage';
import { DaybookPage } from './features/reports/pages/DaybookPage';
import { TripsheetReportPage } from './features/reports/pages/TripsheetReportPage';
import { IndividualReportPage } from './features/reports/pages/IndividualReportPage';
import { DestinationReportPage } from './features/reports/pages/DestinationReportPage';
import { CrossReportPage } from './features/reports/pages/CrossReportPage';
import { DaybookViewPage } from './features/reports/pages/DaybookViewPage';
import { TripsheetDetailPage } from './features/reports/pages/TripsheetDetailPage';
import { NotFoundPage } from './features/errors/pages/NotFoundPage';

const appPages: RouteObject[] = [
  { index: true, element: <DashboardPage /> },
  { path: 'parcels', element: <ParcelsPage /> },
  { path: 'parcels/new', element: <ParcelFormPage /> },
  { path: 'parcels/:id/edit', element: <ParcelFormPage /> },
  { path: 'parcels/:id/print', element: <ParcelPrintPage /> },
  { path: 'tripsheets', element: <TripsheetsPage /> },
  { path: 'tripsheets/new', element: <TripsheetNewPage /> },
  { path: 'tripsheets/vehicle/:id', element: <TripsheetVehiclePage /> },
  { path: 'tripsheets/print', element: <TripsheetPrintPage /> },
  { path: 'vehicles', element: <VehiclesPage /> },
  { path: 'vehicles/new', element: <VehicleFormPage /> },
  { path: 'vehicles/expiry', element: <VehicleExpiryPage /> },
  { path: 'vehicles/:id/edit', element: <VehicleFormPage /> },
  { path: 'employees', element: <EmployeesPage /> },
  { path: 'employees/new', element: <EmployeeFormPage /> },
  { path: 'employees/:id/edit', element: <EmployeeFormPage /> },
  { path: 'attendance', element: <AttendancePage /> },
  { path: 'attendance/new', element: <AddAttendancePage /> },
  { path: 'attendance/:id', element: <EmployeeAttendancePage /> },
  { path: 'departments', element: <DepartmentsPage /> },
  { path: 'departments/:id/edit', element: <DepartmentEditPage /> },
  { path: 'positions', element: <PositionsPage /> },
  { path: 'positions/:id/edit', element: <PositionEditPage /> },
  { path: 'salary/new', element: <SalaryNewPage /> },
  { path: 'salary/advance', element: <AdvancePage /> },
  { path: 'salary/advance/new', element: <AdvanceNewPage /> },
  { path: 'salary/details', element: <SalaryDetailsPage /> },
  { path: 'members', element: <MembersPage /> },
  { path: 'members/:id/edit', element: <MemberEditPage /> },
  { path: 'materials', element: <MaterialsPage /> },
  { path: 'cities', element: <CitiesPage /> },
  { path: 'groups', element: <GroupsPage /> },
  { path: 'groups/members', element: <GroupMembersPage /> },
  { path: 'groups/:id/edit', element: <GroupEditPage /> },
  { path: 'sms/send', element: <SmsSendPage /> },
  { path: 'sms/sent', element: <SmsSentPage /> },
  { path: 'sms/sent/all', element: <SmsNumbersPage type="all" /> },
  { path: 'sms/sent/individual', element: <SmsNumbersPage type="specific" /> },
  { path: 'reports/daybook', element: <DaybookPage /> },
  { path: 'reports/daybook/view', element: <DaybookViewPage /> },
  { path: 'reports/daybook/print', element: <DaybookViewPage print /> },
  { path: 'reports/tripsheets', element: <TripsheetReportPage /> },
  { path: 'reports/tripsheets/:vehicleId', element: <TripsheetDetailPage /> },
  { path: 'reports/tripsheets/:vehicleId/print', element: <TripsheetDetailPage print /> },
  { path: 'reports/individual', element: <IndividualReportPage /> },
  { path: 'reports/destination', element: <DestinationReportPage /> },
  { path: 'reports/destination-new', element: <DestinationReportPage variant="new" /> },
  { path: 'reports/cross', element: <CrossReportPage /> },
  { path: 'activity', element: <ActivityLogPage /> },
  { path: 'returns', element: <ReturnedParcelsPage /> },
  { path: '*', element: <NotFoundPage /> },
];

export const appRoutes: RouteObject[] = [
  { path: '/login', element: <LoginPage /> },
  {
    element: <ProtectedRoute />,
    children: [{ element: <RoleGuard />, children: [{ element: <AppLayout />, children: appPages }] }],
  },
  { path: '*', element: <Navigate to="/login" replace /> },
];
