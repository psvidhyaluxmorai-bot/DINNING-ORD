
import { Outlet } from 'react-router-dom';

import Sidebar from '../components/layout/Sidebar.jsx';
import Topbar from '../components/layout/Topbar.jsx';

import './KitchenDashboardLayout.css';

export default function KitchenDashboardLayout() {
  return (
    <div className="dinesuite-layout app kitchen-dashboard-layout">

      {/* Kitchen Sidebar */}
      <Sidebar
        role="kitchen"
        className="kitchen-sidebar"
        brand={{
          name: 'LUX',
          subtitle: 'CAFE',
          icon: 'chef',
        }}
      />

      {/* Main Dashboard */}
      <div className="dinesuite-main">

        {/* Topbar */}
        <Topbar />

        {/* Kitchen Page Content */}
        <main className="dinesuite-content">
          <Outlet />
        </main>

      </div>

    </div>
  );
}
