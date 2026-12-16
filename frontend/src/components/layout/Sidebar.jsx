
import { NavLink, useLocation } from 'react-router-dom';

import {
  Armchair,
  BookOpen,
  Boxes,
  CalendarDays,
  CalendarCheck2,
  CalendarClock,
  ChartColumn,
  ChefHat,
  CirclePlus,
  ClipboardList,
  Feather,
  Flame,
  LayoutDashboard,
  LifeBuoy,
  MessageSquareWarning,
  PackageSearch,
  ReceiptText,
  ScrollText,
  Settings,
  Store,
  Timer,
  Users,
  UtensilsCrossed,
  QrCode,
  BellRing,
} from 'lucide-react';

import { useAuth } from '../../context/AuthContext.jsx';
import { ROLE_CONFIG } from '../../routes/roleConfig.jsx';
import sidebarPhoto from '../../assets/sidebar-bg.jpg';

import './Sidebar.css';

const NAV_ICONS = {
  Overview: LayoutDashboard,
  Dashboard: LayoutDashboard,
  'Manage Users': Users,
  'Complaint Inbox': MessageSquareWarning,
  Team: Users,
  'Staff & Shifts': Users,
  'Staff Management': Users,
  'Shift Dashboard': CalendarDays,
  'Menu & Pricing': UtensilsCrossed,
  'Menu Availability': BookOpen,
  'Stock Alerts': PackageSearch,
  Inventory: Boxes,
  Reports: ChartColumn,
  Tables: Armchair,
  'Floor View': Armchair,
  'Floor & Tables': Armchair,
  'Reservations & Tables': Armchair,
  'Table Management': Armchair,
  Attendance: CalendarCheck2,
  Shift: CalendarClock,
  'Audit Log': ScrollText,
  'New Order': CirclePlus,
  'Add Items': CirclePlus,
  Orders: ClipboardList,
  'QR Order': QrCode,
  'Live Orders': ChefHat,
  'Kitchen Queue': ChefHat,
  'Help Center': LifeBuoy,
  Stations: Flame,
  'Prep Time': Timer,
  'Ready Orders': BellRing,
  Billing: ReceiptText,
  'Billing & Invoicing': ReceiptText,
  Settings,
};

export default function Sidebar({
  role: roleProp,
  className = '',
  brand,
}) {
  const { user } = useAuth();
  const location = useLocation();

  const role = String(roleProp || user?.role || '').toLowerCase();
  const roleConfig = ROLE_CONFIG[role];
  const nav = roleConfig?.nav || [];

  return (
    <aside
      className={`dinesuite-sidebar${className ? ` ${className}` : ''}`}
      style={{
        '--sidebar-photo': `url(${sidebarPhoto})`,
      }}
    >
      <div className="sidebar-brand">
        <span className="sidebar-feather" aria-hidden="true">
          {brand?.icon === 'chef' ? (
            <ChefHat size={26} strokeWidth={1.4} />
          ) : (
            <Feather size={26} strokeWidth={1.4} />
          )}
        </span>

        <span className="sidebar-wordmark">
          {brand?.name || 'LUX'}
        </span>

        <span className="sidebar-sub">
          {brand?.subtitle || 'CAFE'}
        </span>
      </div>

      <nav
        className="sidebar-navigation"
        aria-label={
          roleConfig
            ? `${roleConfig.label} navigation`
            : 'Main navigation'
        }
      >
        {nav.map((item, index) => {
          const [path = '', label = 'Menu'] = item;

          const Icon = NAV_ICONS[label] || Store;

          const targetPath = path
            ? `/${role}/${path}`
            : `/${role}`;

          return (
            <NavLink
              key={`${role}-${path || 'home'}-${index}`}
              to={targetPath}
              end={path === ''}
              className={({ isActive }) =>
                `sidebar-link${isActive ? ' active' : ''}`
              }
            >
              <span className="sidebar-icon" aria-hidden="true">
                <Icon size={18} strokeWidth={1.7} />
              </span>

              <span className="sidebar-label">
                {label}
              </span>
            </NavLink>
          );
        })}
      </nav>

      <div className="sidebar-bottom" />
    </aside>
  );
}
