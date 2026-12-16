
import OwnerOverview from '../pages/owner/Overview.jsx';
import OwnerUsers from '../pages/owner/Users.jsx';
import OwnerComplaints from '../pages/owner/Complaints.jsx';

import ManagerOverview from '../pages/manager/Overview.jsx';
import ManagerComplaints from '../pages/manager/Complaints.jsx';
import ManagerUsers from '../pages/manager/Users.jsx';
import AuditLog from '../pages/manager/AuditLog.jsx';
import ManagerShiftDashboard from '../pages/manager/ManagerShiftDashboard.jsx';

import MenuManagement from '../pages/menu/MenuManagement.jsx';
import Inventory from '../pages/inventory/Inventory.jsx';
import Reports from '../pages/reports/Reports.jsx';

import StaffAdmin from '../pages/staff/StaffAdmin.jsx';
import LeaveApprovals from '../pages/staff/LeaveApprovals.jsx';

import Tables from '../pages/waiter/Tables.jsx';
import NewOrder from '../pages/waiter/NewOrder.jsx';
import WaiterOrders from '../pages/waiter/Orders.jsx';
import WaiterQrOrder from '../pages/waiter/QrOrder.jsx';

import TablesAdmin from '../pages/tables/TablesAdmin.jsx';

import LiveOrders from '../pages/kitchen/LiveOrders.jsx';
import Stations from '../pages/kitchen/Stations.jsx';
import PrepTime from '../pages/kitchen/PrepTime.jsx';
import ReadyOrders from '../pages/kitchen/ReadyOrders.jsx';
import TicketDetails from '../pages/kitchen/TicketDetails.jsx';
import KitchenMenu from '../pages/kitchen/KitchenMenu.jsx';
import StockAlerts from '../pages/kitchen/StockAlerts.jsx';

import Billing from '../pages/cashier/Billing.jsx';
import AddItems from '../pages/cashier/AddItems.jsx';
import AcceptPayment from '../pages/cashier/AcceptPayment.jsx';
import BillCancel from '../pages/cashier/BillCancel.jsx';
import CashierAttendance from '../pages/cashier/CashierAttendance.jsx';
import CashierShift from '../pages/cashier/CashierShift.jsx';

// Shared navigation items
const MY_ATTENDANCE = {
  nav: ['attendance', 'Attendance', '🕒'],
  route: {
    path: 'attendance',
    element: CashierAttendance,
  },
};

const MY_SHIFT = {
  nav: ['shift', 'Shift', '🗓️'],
  route: {
    path: 'shift',
    element: CashierShift,
  },
};

const HELP_CENTER_NAV = ['help-center', 'Help Center', ''];

const ADMIN_NAV = [
  ['menu', 'Menu & Pricing', '🍽️'],
  ['stock-alerts', 'Stock Alerts', '⚠️'],
  ['inventory', 'Inventory', '📦'],
  ['reports', 'Reports', '📈'],
  ['shifts', 'Shift Dashboard', '🕒'],
  ['staff', 'Staff & Shifts', '🗓️'],
  ['tables-setup', 'Tables', '🪑'],
];

const ADMIN_ROUTES = [
  { path: 'menu', element: MenuManagement },
  { path: 'stock-alerts', element: StockAlerts },
  { path: 'inventory', element: Inventory },
  { path: 'reports', element: Reports },
  { path: 'shifts', element: ManagerShiftDashboard },
  { path: 'staff', element: StaffAdmin },
  { path: 'tables-setup', element: TablesAdmin },
];

export const ROLE_CONFIG = {
  owner: {
    label: 'Owner',
    nav: [
      ['', 'Overview', ''],
      ['complaints', 'Complaint Inbox', ''],
      ['shifts', 'Shift Dashboard', '🕒'],
      ['staff', 'Staff & Shifts', '🗓️'],
      ['users', 'Manage Users', '👥'],
      ['inventory', 'Inventory', '📦'],
      ['leave', 'Leave Approvals', '🏖️'],
      MY_ATTENDANCE.nav,
    ],
    routes: [
      { index: true, element: OwnerOverview },
      { path: 'complaints', element: OwnerComplaints },
      { path: 'shifts', element: ManagerShiftDashboard },
      { path: 'staff', element: StaffAdmin },
      { path: 'users', element: OwnerUsers },
      { path: 'inventory', element: Inventory },
      { path: 'leave', element: LeaveApprovals },
      MY_ATTENDANCE.route,
    ],
  },

  manager: {
    label: 'Manager',
    nav: [
      ['', 'Overview', ''],
      ...ADMIN_NAV,
            ['complaints', 'Complaint Inbox', '📥'],
      ['leave', 'Leave Approvals', '🏖️'],
      ['users', 'Team', '👥'],
      ['audit', 'Audit Log', '🧾'],
      MY_ATTENDANCE.nav,
      MY_SHIFT.nav,
      HELP_CENTER_NAV,
    ],
    routes: [
      { index: true, element: ManagerOverview },
      ...ADMIN_ROUTES,
      { path: 'complaints', element: ManagerComplaints },
      { path: 'leave', element: LeaveApprovals },
      { path: 'users', element: ManagerUsers },
      { path: 'audit', element: AuditLog },
      MY_ATTENDANCE.route,
      MY_SHIFT.route,
    ],
  },

  admin: {
    label: 'Admin',
    nav: [
      ['', 'Attendance', '🕒'],
      MY_SHIFT.nav,
      HELP_CENTER_NAV,
    ],
    routes: [
      { index: true, element: CashierAttendance },
      MY_SHIFT.route,
    ],
  },

  waiter: {
    label: 'Waiter',
    nav: [
      ['', 'Tables', '🪑'],
      ['new-order', 'New Order', '📝'],
      ['orders', 'Orders', '🍽️'],
      ['qr-order', 'QR Order', '📱'],
      MY_ATTENDANCE.nav,
      MY_SHIFT.nav,
      HELP_CENTER_NAV,
    ],
    routes: [
      { index: true, element: Tables },
      { path: 'new-order', element: NewOrder },
      { path: 'orders', element: WaiterOrders },
      { path: 'qr-order', element: WaiterQrOrder },
      MY_ATTENDANCE.route,
      MY_SHIFT.route,
    ],
  },

  kitchen: {
    label: 'Kitchen',
    nav: [
      ['', 'Live Orders', '👨‍🍳'],
      ['stations', 'Stations', '🔥'],
      ['prep-time', 'Prep Time', '⏱️'],
      ['ready-orders', 'Ready Orders', '🔔'],
      ['menu', 'Menu Availability', '📋'],
      ['stock', 'Stock Alerts', '📦'],
      MY_ATTENDANCE.nav,
      MY_SHIFT.nav,
      HELP_CENTER_NAV,
    ],
    routes: [
      { index: true, element: LiveOrders },
      { path: 'stations', element: Stations },
      { path: 'prep-time', element: PrepTime },
      { path: 'ready-orders', element: ReadyOrders },
      { path: 'ticket/:id', element: TicketDetails },
      { path: 'menu', element: KitchenMenu },
      { path: 'stock', element: StockAlerts },
      MY_ATTENDANCE.route,
      MY_SHIFT.route,
    ],
  },

  cashier: {
    label: 'Cashier',
    nav: [
      ['', 'Billing', '💳'],
      MY_ATTENDANCE.nav,
      MY_SHIFT.nav,
    ],
    routes: [
      { index: true, element: Billing },
      MY_ATTENDANCE.route,
      MY_SHIFT.route,
      { path: 'add-items', element: AddItems },
      { path: 'pay/:billId', element: AcceptPayment },
      { path: 'cancel/:billId', element: BillCancel },
    ],
  },
};

export const ROLES = Object.keys(ROLE_CONFIG);
