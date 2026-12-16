import { useEffect, useState } from 'react';
import { Search, ShieldCheck, UserPlus, Users } from 'lucide-react';
import PasswordInput from './PasswordInput.jsx';
import UserDetailsModal from './UserDetailsModal.jsx';
import { api, fieldErrors } from '../services/api.js';
import {
  normalizeUsername,
  validateAccountFields,
  validatePasswordFields,
  validateProfileFields,
} from '../utils/validation.js';
import { Badge, Card, Table } from './ui.jsx';
import './UserManagement.css';

const ALL = ['manager', 'waiter', 'kitchen', 'cashier', 'owner'];
const ROLE_LABELS = {
  manager: 'Manager',
  admin: 'Admin',
  waiter: 'Waiter',
  kitchen: 'Kitchen',
  cashier: 'Cashier',
  owner: 'Owner',
};

export default function UserManagement({ role }) {
  const roles = role === 'owner' ? ALL : ALL.slice(1, -1);
  const empty = {
    username: '', first_name: '', email: '', phone: '', password: '', confirm_password: '', role: roles[0],
  };
  const [form, setForm] = useState(empty);
  const [errs, setErrs] = useState({});
  const [msg, setMsg] = useState({ text: '', ok: false });
  const [users, setUsers] = useState([]);
  const [busy, setBusy] = useState(false);
  const [editUser, setEditUser] = useState(null);
  const [viewUser, setViewUser] = useState(null);
  const [editForm, setEditForm] = useState(null);
  const [editErrors, setEditErrors] = useState({});
  const [editBusy, setEditBusy] = useState(false);

  const load = async () => {
    const r = await api('/api/users/');
    if (r.ok) setUsers(r.data);
  };
  useEffect(() => { load(); }, []);
  const set = (k) => (e) => {
    const value = k === 'username'
      ? normalizeUsername(e.target.value)
      : k === 'phone'
        ? e.target.value.replace(/\D/g, '').slice(0, 10)
        : e.target.value;
    setForm({ ...form, [k]: value });
  };
  const pending = users.filter((u) => !u.is_active && u.role === 'manager');

  const [search, setSearch] = useState('');
  const filteredUsers = users.filter((u) => `${u.username} ${u.first_name} ${u.role}`.toLowerCase().includes(search.toLowerCase()));

  const openEdit = (user) => {
    setEditUser(user);
    setEditForm({
      username: user.username || '',
      first_name: user.first_name || '',
      email: user.email || '',
      phone: user.phone || '',
      role: user.role,
      is_active: user.is_active,
      password: '',
      confirm_password: '',
    });
    setEditErrors({});
  };

  const updateEditField = (field) => (event) => {
    setEditForm((current) => ({ ...current, [field]: event.target.value }));
    setEditErrors((current) => ({ ...current, [field]: '' }));
  };

  const submitEdit = async (event) => {
    event.preventDefault();
    if (!editUser || !editForm) return;

    const { errors, normalized } = validateProfileFields(editForm);
    if (editForm.password || editForm.confirm_password) {
      Object.assign(errors, validatePasswordFields(editForm.password, editForm.confirm_password));
    }
    const editRoles = [...new Set([...ALL, editUser.role])];
    if (!editRoles.includes(editForm.role)) errors.role = 'Please select a valid role.';
    setEditErrors(errors);
    if (Object.keys(errors).length) return;

    setEditBusy(true);
    const body = {
      username: normalized.username,
      first_name: normalized.first_name,
      email: normalized.email,
      phone: normalized.phone,
      role: editForm.role,
      is_active: editForm.is_active,
    };
    if (editForm.password || editForm.confirm_password) {
      body.password = editForm.password;
      body.confirm_password = editForm.confirm_password;
    }
    const r = await api(`/api/users/${editUser.id}/`, { method: 'PATCH', body });
    setEditBusy(false);
    if (r.ok) {
      setEditUser(null);
      setEditForm(null);
      setMsg({ text: `User "${r.data.username}" updated successfully`, ok: true });
      load();
    } else {
      setEditErrors({ ...fieldErrors(r.data), detail: r.data.detail || '' });
    }
  };

  const deleteUser = async (user) => {
    const name = user.first_name || user.username;
    const confirmed = window.confirm(
      `Permanently delete ${name}? This may also delete linked complaints, attendance, shifts, tasks and leave requests. This cannot be undone.`
    );
    if (!confirmed) return;

    const r = await api(`/api/users/${user.id}/`, { method: 'DELETE' });
    setMsg(r.ok
      ? { text: `${name} was deleted`, ok: true }
      : { text: r.data.detail || 'Could not delete this user', ok: false });
    if (r.ok) load();
  };

  const setActive = async (u, is_active) => {
    if (!is_active && !window.confirm(`Remove login access for ${u.first_name || u.username}? Their history will be retained.`)) return;
    const r = await api(`/api/users/${u.id}/`, { method: 'PATCH', body: { is_active } });
    setMsg(r.ok ? { text: `${u.first_name || u.username} ${is_active ? 'is active' : 'was deactivated'}`, ok: true } : { text: r.data.detail || 'Could not change this user', ok: false });
    load();
  };

  const submit = async (e) => {
    e.preventDefault();
    setMsg({ text: '', ok: false });
    const { errors, normalized } = validateAccountFields(form);
    if (!roles.includes(form.role)) errors.role = 'Please select a valid role.';
    setErrs(errors);
    if (Object.keys(errors).length) return;
    setBusy(true);
    const r = await api('/api/users/', { method: 'POST', body: { ...normalized, role: form.role } });
    setBusy(false);
    if (r.ok) { setForm(empty); setMsg({ text: `User "${r.data.username}" created`, ok: true }); load(); }
    else { setErrs(fieldErrors(r.data)); if (r.data.detail) setMsg({ text: r.data.detail, ok: false }); }
  };

  const editField = (key, label, type = 'text') => (
    <div className="field um-field" key={key}>
      <label htmlFor={`edit-user-${key}`}>{label}</label>
      {type === 'password' ? (
        <PasswordInput
          id={`edit-user-${key}`}
          name={`edit-user-${key}`}
          className={`um-input${editErrors[key] ? ' bad' : ''}`}
          value={editForm[key]}
          onChange={updateEditField(key)}
          autoComplete="new-password"
          maxLength={64}
        />
      ) : (
        <input
          id={`edit-user-${key}`}
          name={`edit-user-${key}`}
          className={`um-input${editErrors[key] ? ' bad' : ''}`}
          type={type}
          value={editForm[key]}
          onChange={updateEditField(key)}
          maxLength={key === 'username' ? 30 : key === 'first_name' ? 50 : key === 'email' ? 120 : 20}
          autoComplete="off"
        />
      )}
      <div className="err">{editErrors[key]}</div>
    </div>
  );

  const field = (k, label, type = 'text', max, hint = '') => {
    const inputProps = {
      id: `user-${k}`,
      name: `create-user-${k}`,
      className: `um-input${errs[k] ? ' bad' : ''}`,
      value: form[k],
      onChange: set(k),
      maxLength: max,
      inputMode: k === 'phone' ? 'numeric' : undefined,
      autoComplete: k === 'password' || k === 'confirm_password' ? 'new-password' : 'off',
    };

    return (
      <div className="field um-field">
        <label htmlFor={`user-${k}`}>{label}</label>
        {type === 'password'
          ? <PasswordInput {...inputProps} placeholder={k === 'password' ? 'Enter password' : 'Confirm password'} />
          : <input {...inputProps} type={type} />}
        <div className="err">{errs[k]}</div>
        {hint && <small className="muted">{hint}</small>}
      </div>
    );
  };

  return (
    <div className="user-management">
      <section className="um-overview" aria-label="User overview">
        <div className="um-stat">
          <span className="um-stat-icon"><Users size={18} aria-hidden="true" /></span>
          <span><small>Total users</small><strong>{users.length}</strong></span>
        </div>
        <div className="um-stat">
          <span className="um-stat-icon um-stat-icon-active"><ShieldCheck size={18} aria-hidden="true" /></span>
          <span><small>Active users</small><strong>{users.filter((u) => u.is_active).length}</strong></span>
        </div>
        <div className="um-stat">
          <span className="um-stat-icon um-stat-icon-pending"><UserPlus size={18} aria-hidden="true" /></span>
          <span><small>Awaiting approval</small><strong>{pending.length}</strong></span>
        </div>
      </section>
      <div className="grid-2 user-management-grid">
        <Card className="um-card um-create-card" title={<span className="um-card-title"><span className="um-card-icon"><UserPlus size={17} aria-hidden="true" /></span>Add new user</span>}>
          <form className="um-create-form" onSubmit={submit} autoComplete="off" noValidate>
            <p className="um-form-intro">Create a sign-in account and choose the access level for this team member.</p>
            <div className="um-fields-grid">
              {field('username', 'Username (used to login)', 'text', 30)}
              {field('first_name', 'Full name', 'text', 50)}
              {field('email', 'Email', 'email', 120)}
              {field('phone', 'Phone number', 'tel', 10)}
              <div className="um-password-field">
                {field('password', 'Password', 'password', 64, '8-64 characters; include uppercase, lowercase, a number and a symbol. Avoid username-based or common passwords.')}
              </div>
              {field('confirm_password', 'Confirm password', 'password', 64, 'Must match the password exactly.')}
              <div className="field um-field"><label htmlFor="user-role">Role</label>
                <select id="user-role" className="um-input" value={form.role} onChange={set('role')}>
                  {roles.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
                </select>
                <div className="err">{errs.role}</div></div>
            </div>
            {msg.text && <div className={`alert ${msg.ok ? 'ok' : ''}`}>{msg.text}</div>}
            <button className="btn full um-submit-btn" disabled={busy}>{busy ? 'Creating...' : 'Create user'}</button>
          </form>
        </Card>
        <div>
          {pending.length > 0 && (
            <Card className="um-card um-pending-card" title={<span className="um-card-title"><span className="um-card-icon um-card-icon-pending"><UserPlus size={17} aria-hidden="true" /></span>Waiting for approval <span className="um-count">{pending.length}</span></span>}>
            <div className="um-table-container">
              <Table head={['Username', 'Name', '']}>
                {pending.map((u) => <tr key={u.id}><td data-label="Username"><b>{u.username}</b></td><td data-label="Name">{u.first_name || '-'}</td>
                  <td data-label="Action"><button className="btn sm um-approve-btn" onClick={() => setActive(u, true)}>Approve</button></td></tr>)}
              </Table>
            </div>
            </Card>)}
          <Card className="um-card um-users-card" title={<span className="um-card-title"><span className="um-card-icon"><Users size={17} aria-hidden="true" /></span>Users <span className="um-count">{users.length}</span></span>}>
            <div className="um-table-toolbar">
              <p>Manage staff access and account details.</p>
              <label className="um-search">
                <Search size={16} aria-hidden="true" />
                <input aria-label="Search users" placeholder="Search users..." value={search} onChange={e => setSearch(e.target.value)} />
              </label>
            </div>
            <div className="um-table-container">
              <Table head={['Username', 'Name', 'Role', 'Status', 'Actions']}>
                {filteredUsers.length ? filteredUsers.map((u) => (
                  <tr key={u.id}>
                    <td data-label="Username"><b className="um-username">{u.username}</b></td>
                    <td data-label="Name">{u.first_name || '-'}</td>
                    <td data-label="Role"><Badge tone="blue">{ROLE_LABELS[u.role] || u.role}</Badge></td>
                    <td data-label="Status">
                      {u.is_active ? <Badge tone="green">Active</Badge> : <Badge tone="amber">Inactive</Badge>}
                    </td>
                    <td data-label="Actions"><button type="button" className="btn sm ghost" onClick={() => setViewUser(u)}>View details</button>
                      {u.role === 'owner'
                        ? <span className="um-readonly">Owner account</span>
                        : (
                          <div className="um-row-actions">
                            <button type="button" className="btn sm ghost" onClick={() => openEdit(u)}>
                              Edit
                            </button>
                            <button type="button" className="btn sm ghost um-delete-btn" onClick={() => deleteUser(u)}>
                              Delete
                            </button>
                          </div>
                        )}
                    </td>
                  </tr>
                )) : (
                  <tr><td className="um-empty" colSpan="5">{search ? 'No users match your search.' : 'No users to display yet.'}</td></tr>
                )}
              </Table>
            </div>
          </Card>
        </div>
      </div>
      {viewUser && <UserDetailsModal user={viewUser} onClose={() => setViewUser(null)} />}
      {editUser && editForm && (
        <div className="um-edit-backdrop">
          <form className="um-edit-modal" onSubmit={submitEdit} noValidate>
            <div className="um-edit-head">
              <div>
                <h3>Edit user</h3>
                <p>Update {editUser.username}'s profile or reset their password.</p>
              </div>
              <button type="button" className="um-edit-close" onClick={() => setEditUser(null)} aria-label="Close edit user form">×</button>
            </div>
            {(editErrors.detail || editErrors.non_field_errors) && (
              <div className="alert">{editErrors.detail || editErrors.non_field_errors}</div>
            )}
            <div className="um-edit-fields">
              {editField('username', 'Username')}
              {editField('first_name', 'Full name')}
              {editField('email', 'Email', 'email')}
              {editField('phone', 'Phone number', 'tel')}
              <div className="field um-field">
                <label htmlFor="edit-user-role">Role</label>
                <select
                  id="edit-user-role"
                  className={`um-input${editErrors.role ? ' bad' : ''}`}
                  value={editForm.role}
                  onChange={updateEditField('role')}
                >
                  {[...new Set([...ALL, editUser.role])].map((value) => (
                    <option key={value} value={value}>{ROLE_LABELS[value] || value}</option>
                  ))}
                </select>
                <div className="err">{editErrors.role}</div>
              </div>
              <div className="field um-field">
                <label htmlFor="edit-user-status">Account status</label>
                <select
                  id="edit-user-status"
                  className="um-input"
                  value={editForm.is_active ? 'active' : 'inactive'}
                  onChange={(event) => setEditForm((current) => ({
                    ...current,
                    is_active: event.target.value === 'active',
                  }))}
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
              <p className="um-edit-password-hint">Leave both password fields blank to keep the current password.</p>
              {editField('password', 'New password', 'password')}
              {editField('confirm_password', 'Confirm new password', 'password')}
              <small className="um-edit-password-hint">
                Use 8-64 characters with uppercase, lowercase, a number and a symbol. Avoid names and usernames.
              </small>
            </div>
            <div className="um-edit-actions">
              <button type="button" className="btn ghost" onClick={() => setEditUser(null)} disabled={editBusy}>Cancel</button>
              <button type="submit" className="btn" disabled={editBusy}>{editBusy ? 'Saving...' : 'Save changes'}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}