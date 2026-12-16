import { useState } from 'react';
import { PageHeader } from '../../components/ui.jsx';
import { Table } from '../../components/ui.jsx';
import { useApi } from '../../hooks/useApi.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { api, errorMessage } from '../../services/api.js';

const shortDate = (value) => {
  const [year, month, day] = String(value || '').split('-');
  return year && month && day ? `${day}-${month}-${year}` : value;
};

export default function LeaveApprovals() {
  const { user } = useAuth();
  const [tab, setTab] = useState('pending');
  const [busyId, setBusyId] = useState(null);
  const [message, setMessage] = useState('');
  const path = tab === 'pending' ? 'staff/leave-requests/?status=pending' : 'staff/leave-requests/';
  const { data, loading, error, reload } = useApi(path, { poll: 20000 });
  const all = Array.isArray(data) ? data : [];
  const rows = tab === 'pending' ? all : all.filter((r) => r.status !== 'pending');

  const review = async (request, status) => {
    setBusyId(request.id);
    setMessage('');
    const result = await api(`staff/leave-requests/${request.id}/`, { method: 'PATCH', body: { status } });
    setBusyId(null);
    if (!result.ok) {
      setMessage(errorMessage(result.data));
      return;
    }
    setMessage(`${request.user}'s leave ${status}.`);
    await reload();
  };

  return (
    <>
      <PageHeader title="Leave Approvals" subtitle="Staff leave requests waiting for your decision" />
      <div style={{ display: 'flex', gap: 8, margin: '12px 0' }}>
        <button type="button" className={`btn sm ${tab === 'pending' ? '' : 'ghost'}`} onClick={() => setTab('pending')}>
          Pending
        </button>
        <button type="button" className={`btn sm ${tab === 'history' ? '' : 'ghost'}`} onClick={() => setTab('history')}>
          History
        </button>
      </div>
      {message && <div className="alert" role="status">{message}</div>}
      {error && <div className="alert" role="alert">{error}</div>}
      {loading && !data ? (
        <p>Loading requests...</p>
      ) : (
        <Table head={['Staff', 'Role', 'Dates', 'Reason', 'Status', 'Action']}>
          {rows.length ? rows.map((r) => (
            <tr key={r.id}>
              <td data-label="Staff"><b>{r.user}</b></td>
              <td data-label="Role">{r.role}</td>
              <td data-label="Dates">{shortDate(r.startDate)} to {shortDate(r.endDate)}</td>
              <td data-label="Reason">{r.reason || '-'}</td>
              <td data-label="Status">{r.status}</td>
              <td data-label="Action">
                {r.status === 'pending' && r.userId !== user?.id ? (
                  <div className="um-row-actions">
                    <button type="button" className="btn sm" disabled={busyId === r.id} onClick={() => review(r, 'approved')}>Approve</button>
                    <button type="button" className="btn sm ghost" disabled={busyId === r.id} onClick={() => review(r, 'rejected')}>Reject</button>
                  </div>
                ) : '—'}
              </td>
            </tr>
          )) : (
            <tr><td colSpan="6">{tab === 'pending' ? 'No pending leave requests.' : 'No leave history yet.'}</td></tr>
          )}
        </Table>
      )}
    </>
  );
}