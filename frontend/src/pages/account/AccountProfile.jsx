
import { useEffect, useState } from 'react';

import {
  ArrowLeft,
  AtSign,
  CheckCircle2,
  KeyRound,
  Mail,
  Phone,
  ShieldCheck,
  UserRound,
} from 'lucide-react';

import { Link } from 'react-router-dom';

import { useAuth } from '../../context/AuthContext.jsx';
import { ROLE_CONFIG } from '../../routes/roleConfig.jsx';

import {
  PROFILE_PREFERENCES_EVENT,
  readProfilePreferences,
} from '../../utils/profilePreferences.js';

import './Account.css';

const ACCESS = {
  owner: [
    'Restaurant overview and reports',
    'Team and user management',
    'Complaint inbox',
  ],

  manager: [
    'Menu, inventory and reports',
    'Staff, shifts and attendance',
    'Team and audit log',
  ],

  cashier: [
    'Billing and payments',
    'Attendance and clock in',
    'Personal shift schedule',
  ],

  kitchen: [
    'Live orders and stations',
    'Menu availability and stock',
    'Attendance and shift schedule',
  ],

  waiter: [
    'Tables, orders and reservations',
    'Daily checklist and attendance',
    'Personal shift schedule',
  ],

  admin: [
    'Daily checklist',
    'Attendance and clock in',
    'Personal shift schedule',
  ],
};

const DEFAULT_PREFERENCES = {
  showContactDetails: true,
  showAccountStatus: true,
};

export default function AccountProfile() {
  const { user } = useAuth();

  const [preferences, setPreferences] = useState(() => {
    try {
      return {
        ...DEFAULT_PREFERENCES,
        ...(readProfilePreferences() || {}),
      };
    } catch (error) {
      console.error('Profile preferences error:', error);
      return DEFAULT_PREFERENCES;
    }
  });

  // Sync profile preferences
  useEffect(() => {
    const syncPreferences = () => {
      try {
        setPreferences({
          ...DEFAULT_PREFERENCES,
          ...(readProfilePreferences() || {}),
        });
      } catch (error) {
        console.error('Unable to sync profile preferences:', error);
      }
    };

    window.addEventListener(
      PROFILE_PREFERENCES_EVENT,
      syncPreferences,
    );

    window.addEventListener('storage', syncPreferences);

    return () => {
      window.removeEventListener(
        PROFILE_PREFERENCES_EVENT,
        syncPreferences,
      );

      window.removeEventListener(
        'storage',
        syncPreferences,
      );
    };
  }, []);

  const role = String(user?.role || 'admin')
    .trim()
    .toLowerCase();

  const roleLabel = ROLE_CONFIG[role]?.label || 'Staff';

  const displayName =
    user?.first_name?.trim() ||
    user?.username ||
    'Account';

  const username = user?.username || 'account';

  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

  // Personal contact details
  const contactDetails = [
    {
      icon: AtSign,
      label: 'Username',
      value: user?.username,
    },
    ...(preferences.showContactDetails
      ? [
          {
            icon: Mail,
            label: 'Email address',
            value: user?.email,
          },
          {
            icon: Phone,
            label: 'Phone number',
            value: user?.phone,
          },
        ]
      : []),
  ];

  const accessItems = ACCESS[role] || ACCESS.admin;

  return (
    <div className="account-page">

      {/* Back button */}
      <Link
        className="account-back"
        to={`/${role}`}
      >
        <ArrowLeft size={16} />
        Back to dashboard
      </Link>

      {/* Page heading */}
      <header className="account-page-head">
        <span className="account-eyebrow">
          My account
        </span>

        <h1>Profile</h1>

        <p>
          Your personal details and workspace access
          in one place.
        </p>
      </header>

      {/* Profile hero */}
      <section className="account-hero">

        <div
          className="account-hero-avatar"
          data-role={role}
        >
          {initials || <UserRound size={34} />}
        </div>

        <div className="account-hero-copy">
          <span>{roleLabel} account</span>

          <h2>{displayName}</h2>

          <p>@{username}</p>
        </div>

        {preferences.showAccountStatus && (
          <div className="account-hero-status">
            <ShieldCheck size={17} />

            <span>
              <small>Account status</small>

              <b>
                {user?.is_active === false
                  ? 'Inactive'
                  : 'Active'}
              </b>
            </span>
          </div>
        )}

      </section>

      {/* Profile content */}
      <div className="account-grid">

        {/* Personal details */}
        <section className="account-card">

          <div className="account-card-head">

            <span>
              <UserRound size={19} />
            </span>

            <div>
              <h2>Personal details</h2>

              <p>
                Information saved with your account.
              </p>
            </div>

          </div>

          <dl className="account-detail-list">

            {contactDetails.map(
              ({ icon: Icon, label, value }) => (
                <div key={label}>
                  <dt>
                    <Icon size={16} />
                    {label}
                  </dt>

                  <dd>
                    {value || 'Not added'}
                  </dd>
                </div>
              ),
            )}

            <div>
              <dt>
                <KeyRound size={16} />
                Password
              </dt>

              <dd>••••••••</dd>
            </div>

          </dl>

        </section>

        {/* Workspace access */}
        <section className="account-card">

          <div className="account-card-head">

            <span>
              <CheckCircle2 size={19} />
            </span>

            <div>
              <h2>Workspace access</h2>

              <p>
                Available for your {roleLabel.toLowerCase()} role.
              </p>
            </div>

          </div>

          <ul className="account-access-list">

            {accessItems.map((item) => (
              <li key={item}>
                <CheckCircle2 size={16} />
                {item}
              </li>
            ))}

          </ul>

          <div className="account-note">
          
          </div>

        </section>

      </div>

    </div>
  );
}
