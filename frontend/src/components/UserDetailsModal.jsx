import './UserDetailsModal.css';

const ROLE_NAMES = {
  owner: 'Owner', manager: 'Manager', cashier: 'Cashier', kitchen: 'Kitchen', waiter: 'Waiter', admin: 'Admin',
};

export default function UserDetailsModal({ user, onClose }) {
  const rows = [
    ['Username', user.username],
    ['Name', user.first_name || '-'],
    ['Role', ROLE_NAMES[user.role] || user.role],
    ['Email', user.email || 'Not added'],
    ['Phone number', user.phone || 'Not added'],
    ['Status', user.is_active === false ? 'Inactive' : 'Active'],
  ];

  return (
    <div className="ud-backdrop" role="presentation" onClick={onClose}>
      <div className="ud-card" role="dialog" aria-modal="true" aria-label="User details" onClick={(e) => e.stopPropagation()}>
        <div className="ud-head">
          <h3>User details</h3>
          <button type="button" className="ud-close" onClick={onClose} aria-label="Close">×</button>
        </div>
        <dl className="ud-list">
          {rows.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}