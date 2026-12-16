
import { Navigate, Route, Routes } from 'react-router-dom';

import OwnerDashboardLayout from './layouts/OwnerDashboardLayout.jsx';
import ManagerDashboardLayout from './layouts/ManagerDashboardLayout.jsx';
import AdminDashboardLayout from './layouts/AdminDashboardLayout.jsx';
import WaiterDashboardLayout from './layouts/WaiterDashboardLayout.jsx';
import KitchenDashboardLayout from './layouts/KitchenDashboardLayout.jsx';
import CashierDashboardLayout from './layouts/CashierDashboardLayout.jsx';

import ProtectedRoute from './routes/ProtectedRoute.jsx';
import { ROLE_CONFIG } from './routes/roleConfig.jsx';

import Login from './components/login/Login.jsx';
import ManagerRegister from './components/login/ManagerRegister.jsx';

import AccountProfile from './pages/account/AccountProfile.jsx';
import AccountSettings from './pages/account/AccountSettings.jsx';

import QrCustomerOrder from './pages/qr/QrCustomerOrder.jsx';
import HelpCenter from './components/HelpCenter.jsx';

const ROLE_LAYOUTS = {
  owner: OwnerDashboardLayout,
  manager: ManagerDashboardLayout,
  admin: AdminDashboardLayout,
  waiter: WaiterDashboardLayout,
  kitchen: KitchenDashboardLayout,
  cashier: CashierDashboardLayout,
};

export default function App() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/login" element={<Login />} />

      <Route
        path="/manager-register"
        element={<Navigate to="/owner-register" replace />}
      />

      <Route
        path="/owner-register"
        element={<ManagerRegister />}
      />

      <Route
        path="/qr-order/:tableNumber"
        element={<QrCustomerOrder />}
      />

      {/* Role-based Dashboard Routes */}
      {Object.entries(ROLE_CONFIG).map(([role, config]) => {
        const Layout = ROLE_LAYOUTS[role];

        if (!Layout) return null;

        return (
          <Route
            key={role}
            path={`/${role}`}
            element={
              <ProtectedRoute role={role}>
                <Layout />
              </ProtectedRoute>
            }
          >
            {/* Dashboard Pages */}
            {config.routes.map((route, index) => {
              const Component = route.element;

              if (!Component) return null;

              if (route.index) {
                return (
                  <Route
                    key={`${role}-index-${index}`}
                    index
                    element={<Component />}
                  />
                );
              }

              return (
                <Route
                  key={`${role}-${route.path}`}
                  path={route.path}
                  element={<Component />}
                />
              );
            })}

            {/* Help Center */}
            {role !== 'owner' && (
              <Route
                path="help-center"
                element={<HelpCenter role={role} />}
              />
            )}

            {/* Shared Profile Page */}
            <Route
              path="profile"
              element={<AccountProfile />}
            />

            {/* Shared Settings Page */}
            <Route
              path="settings"
              element={<AccountSettings />}
            />

            {/* Invalid Dashboard Route */}
            <Route
              path="*"
              element={<Navigate to={`/${role}`} replace />}
            />
          </Route>
        );
      })}

      {/* Default Routes */}
      <Route
        path="/"
        element={<Navigate to="/login" replace />}
      />

      <Route
        path="*"
        element={<Navigate to="/login" replace />}
      />
    </Routes>
  );
}
