
import { Outlet } from 'react-router-dom';

import Sidebar from '../components/layout/Sidebar.jsx';
import Topbar from '../components/layout/Topbar.jsx';

import './ManagerDashboardLayout.css';

export default function ManagerDashboardLayout() {
  return (
    <div className="dinesuite-layout app manager-dashboard-layout">

      {/* Manager Sidebar */}
      <Sidebar
        role="manager"
        className="manager-sidebar"
        brand={{
          name: 'LUX',
          subtitle: 'CAFE',
        }}
      />

      {/* Main Dashboard */}
      <div className="dinesuite-main">

        {/* Top Navigation */}
        <Topbar />

        {/* Page Content */}
        <main className="dinesuite-content">
          <Outlet />
        </main>

      </div>

    </div>
  );
}
