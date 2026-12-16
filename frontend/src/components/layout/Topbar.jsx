
import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  LogOut,
  UserRound,
} from 'lucide-react';

import {
  Link,
  useLocation,
  useNavigate,
} from 'react-router-dom';

import { useAuth } from '../../context/AuthContext.jsx';
import { ROLE_CONFIG } from '../../routes/roleConfig.jsx';

import GlobalSearch from './GlobalSearch.jsx';
import NotificationBell from './NotificationBell.jsx';
import './Topbar.css';

export default function Topbar() {
  const { user, logout } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();

  const [open, setOpen] = useState(false);

  const profileRef = useRef(null);
  const triggerRef = useRef(null);

  // Normalize role
  const role = String(user?.role || '')
    .trim()
    .toLowerCase();

  const roleLabel = ROLE_CONFIG[role]?.label || 'Staff';

  const displayName =
    user?.first_name?.trim() ||
    user?.username ||
    'Account';

  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

  const currentPath =
    location.pathname.replace(/\/+$/, '') || '/';

  const accountSection = currentPath.endsWith('/profile')
    ? 'Profile'
    : currentPath.endsWith('/settings')
      ? 'Settings'
      : '';

  const section = ROLE_CONFIG[role]?.nav?.find(
    ([path]) => {
      const routePath = `/${role}/${path}`.replace(/\/+$/, '');
      return routePath === currentPath;
    },
  );

  const showContext =
    ['owner', 'manager', 'waiter'].includes(role) ||
    Boolean(accountSection);

  const workspace =
    role === 'waiter'
      ? 'Service workspace'
      : role === 'manager'
        ? 'Manager workspace'
        : `${roleLabel} workspace`;

  const fallback =
    accountSection ||
    (role === 'waiter' ? 'Tables' : 'Overview');

  // Close profile menu when route changes
  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  // Close menu on outside click and Escape
  useEffect(() => {
    if (!open) return undefined;

    const closeOnOutsideClick = (event) => {
      if (
        profileRef.current &&
        !profileRef.current.contains(event.target)
      ) {
        setOpen(false);
      }
    };

    const closeOnEscape = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener(
      'mousedown',
      closeOnOutsideClick,
    );

    document.addEventListener(
      'keydown',
      closeOnEscape,
    );

    return () => {
      document.removeEventListener(
        'mousedown',
        closeOnOutsideClick,
      );

      document.removeEventListener(
        'keydown',
        closeOnEscape,
      );
    };
  }, [open]);

  const handleProfile = () => {
    if (!role || !ROLE_CONFIG[role]) {
      console.error('Invalid user role:', user?.role);
      return;
    }

    setOpen(false);
    navigate(`/${role}/profile`);
  };

  const handleLogout = async () => {
    setOpen(false);

    try {
      await logout();
    } finally {
      navigate('/login', { replace: true });
    }
  };

  return (
    <header className="dinesuite-topbar">

      {showContext && (
        <div
          className={`topbar-crumb${
            role === 'owner' ? ' owner-topbar-crumb' : ''
          }`}
        >
          <span>{workspace}</span>

          <span className="topbar-crumb-sep">/</span>

          <b>{section?.[1] || fallback}</b>
        </div>
      )}

      <div className="topbar-actions">

        <GlobalSearch />

        <NotificationBell />

        <div
          className="topbar-profile"
          ref={profileRef}
        >

          <button
            ref={triggerRef}
            type="button"
            className={`topbar-user topbar-profile-trigger${
              open ? ' open' : ''
            }`}
            data-role={role}
            onClick={() => setOpen((value) => !value)}
            aria-label="Open profile menu"
            aria-haspopup="menu"
            aria-expanded={open}
            aria-controls="topbar-profile-menu"
          >
            <span
              className="topbar-avatar"
              aria-hidden="true"
            >
              {initials || <UserRound size={19} />}
            </span>

            <span className="topbar-user-copy">
              <strong>{displayName}</strong>
              <span>{roleLabel}</span>
            </span>

            <ChevronDown
              className="topbar-profile-chevron"
              size={15}
            />
          </button>

          {open && (
            <div
              className="topbar-profile-menu"
              id="topbar-profile-menu"
              role="menu"
            >

              <div className="topbar-profile-head">

                <div className="topbar-profile-identity">

                  <span
                    className="topbar-profile-avatar"
                    data-role={role}
                    aria-hidden="true"
                  >
                    {initials || <UserRound size={25} />}
                  </span>

                  <div>
                    <strong>{displayName}</strong>

                    <span
                      className="topbar-role-badge"
                      data-role={role}
                    >
                      {roleLabel}
                    </span>
                  </div>

                </div>

              </div>

              <div className="topbar-profile-links">

                {/* Profile */}
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleProfile}
                >
                  <span className="topbar-menu-icon">
                    <UserRound size={18} />
                  </span>

                  <span>
                    <b>Profile</b>
                    <small>
                      View your account details
                    </small>
                  </span>
                </button>

                {/* Logout */}
                <button
                  type="button"
                  role="menuitem"
                  className="topbar-profile-logout"
                  onClick={handleLogout}
                >
                  <span className="topbar-menu-icon">
                    <LogOut size={18} />
                  </span>

                  <span>
                    <b>Logout</b>
                    <small>
                      Sign out of this device
                    </small>
                  </span>
                </button>

              </div>
            </div>
          )}

        </div>
      </div>
    </header>
  );
}
