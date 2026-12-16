// frontend/src/pages/staff/MonthlyAttendance.jsx

import { useEffect, useRef, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';

import { Empty } from '../../components/ui.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useApi } from '../../hooks/useApi.js';
import { api, errorMessage } from '../../services/api.js';
import { hours, time12 } from '../../utils/format.js';
import './MonthlyAttendance.css';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const MARKS = {
  P: { label: 'P', cls: 'p', name: 'Present' },
  HD: { label: 'HD', cls: 'hd', name: 'Half Day' },
  CL: { label: 'CL', cls: 'cl', name: 'Casual Leave' },
  A: { label: 'A', cls: 'absent', name: 'Absent' },
  H: { label: 'H', cls: 'h', name: 'Holiday' },
  WO: { label: 'WO', cls: 'wo', name: 'Weekly off' },
  WORKING: { label: 'P', cls: 'p', name: 'Present' },
  PENDING: { label: 'Wait', cls: 'pending', name: 'Leave approval pending' },
};

const firstOfMonth = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), 1);
const monthKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
const monthName = (d) => d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
const displayLeaveDate = (value) => {
  const [year, month, day] = value.split('-');
  return `${day}-${month}-${year}`;
};

const dayLabel = (day) => new Date(`${day.date}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short' });

const dayInfo = (day) => {
  const label = dayLabel(day);
  if (day.beforeJoin) return `${label} · Before joining`;
  if (['P', 'HD', 'WORKING'].includes(day.status)) {
    const span = day.open ? `${time12(day.in)} – now` : `${time12(day.in)} – ${time12(day.out)}`;
    return `${label} · ${MARKS[day.status].name} · ${span} · ${hours(day.hours)}`;
  }
  if (['CL', 'A', 'PENDING'].includes(day.status)) {
    return `${label} · ${MARKS[day.status].name}`;
  }
  if (day.holiday) return `${label} · ${day.holiday}`;
  if (day.future) return `${label} · Upcoming`;
  return `${label} · ${MARKS[day.status]?.name || 'No record'}`;
};

function isoToDisplay(value) {
  if (!value) return '';
  const [year, month, day] = value.split('-');
  return year && month && day ? `${day}-${month}-${year}` : '';
}

function displayToIso(value) {
  const digits = value.replace(/\D/g, '');
  if (digits.length !== 8) return '';

  const day = Number(digits.slice(0, 2));
  const month = Number(digits.slice(2, 4));
  const year = Number(digits.slice(4, 8));
  if (!year || month < 1 || month > 12 || day < 1 || day > 31) return '';

  const date = new Date(0);
  date.setFullYear(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return '';
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function LeaveDateInput({ value, onChange, min, label }) {
  const [draft, setDraft] = useState(() => isoToDisplay(value));
  const picker = useRef(null);
  const lastSentValue = useRef(value);

  useEffect(() => {
    if (value !== lastSentValue.current) {
      lastSentValue.current = value;
      setDraft(isoToDisplay(value));
    }
  }, [value]);

  const changeDraft = (event) => {
    const digits = event.target.value.replace(/\D/g, '').slice(0, 8);
    const formatted = digits.length <= 2
      ? digits
      : digits.length <= 4
        ? `${digits.slice(0, 2)}-${digits.slice(2)}`
        : `${digits.slice(0, 2)}-${digits.slice(2, 4)}-${digits.slice(4)}`;
    setDraft(formatted);
    const nextValue = displayToIso(formatted);
    lastSentValue.current = nextValue;
    onChange(nextValue);
  };

  const changeFromPicker = (event) => {
    const nextValue = event.target.value;
    lastSentValue.current = nextValue;
    setDraft(isoToDisplay(nextValue));
    onChange(nextValue);
  };

  const preventExtraDigits = (event) => {
    const input = event.currentTarget;
    if (!event.nativeEvent.inputType?.startsWith('insert')) return;
    const digitCount = input.value.replace(/\D/g, '').length;
    if (digitCount >= 8 && input.selectionStart === input.selectionEnd) {
      event.preventDefault();
    }
  };

  const preventOverlongPaste = (event) => {
    const input = event.currentTarget;
    const currentCount = input.value.replace(/\D/g, '').length;
    const selectedCount = input.value.slice(input.selectionStart, input.selectionEnd).replace(/\D/g, '').length;
    const pastedCount = event.clipboardData.getData('text').replace(/\D/g, '').length;
    if (currentCount - selectedCount + pastedCount > 8) event.preventDefault();
  };

  const preventExtraKey = (event) => {
    const input = event.currentTarget;
    if (/^\d$/.test(event.key)
      && input.value.replace(/\D/g, '').length >= 8
      && input.selectionStart === input.selectionEnd) {
      event.preventDefault();
    }
  };

  const openPicker = () => {
    if (typeof picker.current?.showPicker === 'function') {
      picker.current.showPicker();
    } else {
      picker.current?.click();
    }
  };

  return (
    <div className="ma-date-field">
      <input
        className="ma-date-text"
        type="text"
        inputMode="numeric"
        autoComplete="off"
        maxLength={10}
        placeholder="DD-MM-YYYY"
        value={draft}
        onChange={changeDraft}
        onKeyDown={preventExtraKey}
        onBeforeInput={preventExtraDigits}
        onPaste={preventOverlongPaste}
        aria-label={label}
        required
      />
      <button
        type="button"
        className="ma-date-picker-button"
        onClick={openPicker}
        aria-label={`Open calendar for ${label.toLowerCase()}`}
      >
        <CalendarDays size={15} aria-hidden="true" />
      </button>
      <input
        ref={picker}
        className="ma-date-picker"
        type="date"
        value={value}
        min={min}
        onChange={changeFromPicker}
        aria-label={`Choose ${label.toLowerCase()} from calendar`}
        tabIndex={-1}
        aria-hidden="true"
      />
    </div>
  );
}

export default function MonthlyAttendance({ people = [], self = false }) {
  const { user: currentUser } = useAuth();
  const [month, setMonth] = useState(() => firstOfMonth());
  const [picked, setPicked] = useState('');
  const [leaveForm, setLeaveForm] = useState({ startDate: '', endDate: '', reason: '' });
  const [leaveMessage, setLeaveMessage] = useState('');
  const [leaveBusy, setLeaveBusy] = useState(false);
  const [editingLeave, setEditingLeave] = useState(null);
  const [reviewing, setReviewing] = useState(null);
  const now = new Date();
  const minLeaveDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  const person = people.find((p) => String(p.id) === picked) || people[0] || null;
  const who = person ? String(person.id) : '';
  const attendance = useApi(
    self
      ? `staff/attendance/summary/?month=${monthKey(month)}`
      : who
        ? `staff/attendance/summary/?user=${who}&month=${monthKey(month)}`
        : null,
    { poll: 60000 },
  );
  const leaveRequestsApi = useApi(
    self ? 'staff/leave-requests/?mine=1' : 'staff/leave-requests/?status=pending',
    { poll: 60000 },
  );
  const { data, loading } = attendance;
  
  // Refresh the calendar straight after a check-in or check-out, instead of waiting for the 60-second poll.
  useEffect(() => {
    const refresh = () => {
      attendance.reload();
      leaveRequestsApi.reload();
    };
    window.addEventListener('attendance:updated', refresh);
    return () => window.removeEventListener('attendance:updated', refresh);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attendance.reload, leaveRequestsApi.reload]);

  const counts = data?.counts || { P: 0, HD: 0, CL: 0, A: 0, H: 0, WO: 0 };
  const days = data?.days || [];
  const lead = data?.lead ?? 0;
  const leaveRequests = Array.isArray(leaveRequestsApi.data) ? leaveRequestsApi.data : [];

  const current = firstOfMonth();
  const monthsFromToday = (month.getFullYear() - current.getFullYear()) * 12 + (month.getMonth() - current.getMonth());
  const MONTH_RANGE = 12;
  const shiftMonth = (delta) => setMonth((m) => new Date(m.getFullYear(), m.getMonth() + delta, 1));

  const submitLeaveRequest = async (event) => {
    event.preventDefault();
    setLeaveMessage('');
    if (!leaveForm.startDate || !leaveForm.endDate
      || leaveForm.startDate < minLeaveDate
      || leaveForm.endDate < leaveForm.startDate) {
      setLeaveMessage('Choose a valid start and end date.');
      return;
    }
    setLeaveBusy(true);
    const result = await api(
      editingLeave ? `staff/leave-requests/${editingLeave.id}/` : 'staff/leave-requests/',
      { method: editingLeave ? 'PATCH' : 'POST', body: leaveForm },
    );
    setLeaveBusy(false);
    if (!result.ok) {
      setLeaveMessage(errorMessage(result.data));
      return;
    }
    setLeaveForm({ startDate: '', endDate: '', reason: '' });
    setLeaveMessage(editingLeave ? 'Leave request updated.' : 'Leave request submitted for approval.');
    setEditingLeave(null);
    await Promise.all([leaveRequestsApi.reload(), attendance.reload()]);
  };

  const editLeaveRequest = (request) => {
    setEditingLeave(request);
    setLeaveForm({
      startDate: request.startDate,
      endDate: request.endDate,
      reason: request.reason || '',
    });
    setLeaveMessage('');
  };

  const cancelLeaveEdit = () => {
    setEditingLeave(null);
    setLeaveForm({ startDate: '', endDate: '', reason: '' });
    setLeaveMessage('');
  };

  const deleteLeaveRequest = async (request) => {
    if (!window.confirm(`Delete your leave request for ${displayLeaveDate(request.startDate)} – ${displayLeaveDate(request.endDate)}?`)) return;
    setLeaveBusy(true);
    setLeaveMessage('');
    const result = await api(`staff/leave-requests/${request.id}/`, { method: 'DELETE' });
    setLeaveBusy(false);
    if (!result.ok) {
      setLeaveMessage(errorMessage(result.data));
      return;
    }
    if (editingLeave?.id === request.id) cancelLeaveEdit();
    setLeaveMessage('Leave request deleted.');
    await Promise.all([leaveRequestsApi.reload(), attendance.reload()]);
  };

  const reviewLeaveRequest = async (request, status) => {
    setReviewing(request.id);
    setLeaveMessage('');
    const result = await api(`staff/leave-requests/${request.id}/`, { method: 'PATCH', body: { status } });
    setReviewing(null);
    if (!result.ok) {
      setLeaveMessage(errorMessage(result.data));
      return;
    }
    setLeaveMessage(`Leave request ${status}.`);
    await Promise.all([leaveRequestsApi.reload(), attendance.reload()]);
  };

  if (!self && !people.length) {
    return <section className="ma-panel"><Empty text="No staff accounts yet" /></section>;
  }

  return (
    <section className="ma-panel sa-anim">
      <header className="ma-head">
        <h3>{self ? 'Attendance' : 'Monthly Attendance'}</h3>

        <div className="ma-tools">
          {!self && (
            <select className="ma-who" value={who} onChange={(e) => setPicked(e.target.value)} aria-label="Staff member">
              {people.map((p) => (
                <option key={p.id} value={p.id}>{p.first_name || p.username}</option>
              ))}
            </select>
          )}

          <div className="ma-nav">
            <button type="button" className="ma-nav-btn" onClick={() => shiftMonth(-1)} disabled={monthsFromToday <= -MONTH_RANGE} aria-label="Previous month">
              <ChevronLeft size={18} strokeWidth={2.4} />
            </button>
            <span className="ma-month">{monthName(month)}</span>
            <button type="button" className="ma-nav-btn" onClick={() => shiftMonth(1)} disabled={monthsFromToday >= MONTH_RANGE} aria-label="Next month">
              <ChevronRight size={18} strokeWidth={2.4} />
            </button>
          </div>
        </div>
      </header>

      <div className="ma-stats">
        {[
          ['P', 'Present'],
          ['HD', 'Half Day'],
          ['CL', 'Casual Leave'],
          ['A', 'Absent'],
          ['H', 'Holiday'],
          ['WO', 'Weekly Off'],
        ].map(([key, label]) => (
          <div key={key} className={`ma-stat ${MARKS[key].cls}`}>
            <small>{label}</small>
            <span className="ma-stat-val">{counts[key] || 0}</span>
          </div>
        ))}
      </div>

      {loading ? (
        <div className="ma-loading">Loading attendance...</div>
      ) : (
        <>
          <div className="ma-week">
            {WEEKDAYS.map((w) => <span key={w}>{w}</span>)}
          </div>

          <div className="ma-grid">
            {Array.from({ length: lead }).map((_, i) => (
              <span className="ma-cell is-blank" key={`blank-${i}`} aria-hidden="true" />
            ))}

            {days.map((day) => (
              <div
                key={day.date}
                className={[
                  'ma-cell',
                  day.status ? `is-${MARKS[day.status]?.cls || 'open'}` : 'is-open',
                  day.future ? 'is-future' : '',
                  day.today ? 'is-today' : '',
                  day.beforeJoin ? 'is-before-join' : '',
                  day.open ? 'is-live-checkin' : '',
                ].filter(Boolean).join(' ')}
                title={dayInfo(day)}
              >
                <span className="ma-day">{day.day}</span>
                {day.status && <b className="ma-mark">{MARKS[day.status]?.label}</b>}
              </div>
            ))}
          </div>
        </>
      )}

      <section className="ma-leave-section" aria-label={self ? 'Leave requests' : 'Leave approvals'}>
        {self ? (
          <>
            <div className="ma-leave-heading">
              <div><h4>{editingLeave ? 'Edit leave request' : 'Request leave'}</h4><p>Casual leave is counted only after Manager/Owner approval.</p></div>
            </div>
            <form className="ma-leave-form" onSubmit={submitLeaveRequest}>
              <label>From
                <LeaveDateInput
                  label="Leave start date"
                  value={leaveForm.startDate}
                  min={minLeaveDate}
                  onChange={(startDate) => setLeaveForm((form) => ({ ...form, startDate }))}
                />
              </label>
              <label>To
                <LeaveDateInput
                  label="Leave end date"
                  value={leaveForm.endDate}
                  min={leaveForm.startDate || minLeaveDate}
                  onChange={(endDate) => setLeaveForm((form) => ({ ...form, endDate }))}
                />
              </label>
              <label className="ma-leave-reason">Reason (optional)<input maxLength={250} value={leaveForm.reason} onChange={(e) => setLeaveForm((form) => ({ ...form, reason: e.target.value }))} /></label>
              <div className="ma-leave-actions">
                <button type="submit" className="ma-leave-submit" disabled={leaveBusy}>{leaveBusy ? 'Saving...' : editingLeave ? 'Save changes' : 'Submit request'}</button>
                {editingLeave && <button type="button" className="ma-leave-cancel" onClick={cancelLeaveEdit} disabled={leaveBusy}>Cancel edit</button>}
              </div>
            </form>
            {leaveMessage && <p className="ma-leave-message" role="status">{leaveMessage}</p>}
            {leaveRequestsApi.error && <p className="ma-leave-error" role="alert">{leaveRequestsApi.error}</p>}
            <div className="ma-leave-list">
              <h5>Your leave requests</h5>
              {leaveRequestsApi.error ? null : leaveRequestsApi.loading ? <p className="ma-leave-empty">Loading requests...</p> : leaveRequests.length === 0 ? (
                <p className="ma-leave-empty">No leave requests yet.</p>
              ) : leaveRequests.map((request) => (
                <article className="ma-leave-item" key={request.id}>
                  <div><b>{displayLeaveDate(request.startDate)} – {displayLeaveDate(request.endDate)}</b>{request.reason && <small>{request.reason}</small>}</div>
                  <span className={`ma-leave-status ${request.status}`}>{request.status}</span>
                  {request.reviewNote && <small className="ma-review-note">{request.reviewNote}</small>}
                  {request.status === 'pending' && (
                    <div className="ma-own-leave-actions">
                      <button type="button" onClick={() => editLeaveRequest(request)} disabled={leaveBusy}>Edit</button>
                      <button type="button" className="delete" onClick={() => deleteLeaveRequest(request)} disabled={leaveBusy}>Delete</button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          </>
        ) : (
          <>
            <div className="ma-leave-heading">
              <div><h4>Leave approvals</h4><p>Approve requests to apply the monthly CL allowance.</p></div>
              <span className="ma-request-count">{leaveRequests.length} pending</span>
            </div>
            {leaveMessage && <p className="ma-leave-message" role="status">{leaveMessage}</p>}
            {leaveRequestsApi.error && <p className="ma-leave-error" role="alert">{leaveRequestsApi.error}</p>}
            {leaveRequestsApi.error ? null : leaveRequestsApi.loading ? <p className="ma-leave-empty">Loading requests...</p> : leaveRequests.length === 0 ? (
              <p className="ma-leave-empty">No pending leave requests.</p>
            ) : (
              <div className="ma-approval-list">
                {leaveRequests.map((request) => (
                  <article className="ma-leave-item ma-approval-item" key={request.id}>
                    <div className="ma-approval-copy">
                      <b>{request.user} <small>{request.role}</small></b>
                      <span>{displayLeaveDate(request.startDate)} – {displayLeaveDate(request.endDate)}</span>
                      {request.reason && <small>{request.reason}</small>}
                    </div>
                    {request.userId === currentUser?.id ? (
                      <span className="ma-review-wait">Needs another approver</span>
                    ) : (
                      <div className="ma-approval-actions">
                        <button type="button" className="ma-approve" disabled={reviewing === request.id} onClick={() => reviewLeaveRequest(request, 'approved')}>
                          {reviewing === request.id ? 'Saving...' : 'Approve'}
                        </button>
                        <button type="button" className="ma-reject" disabled={reviewing === request.id} onClick={() => reviewLeaveRequest(request, 'rejected')}>
                          Reject
                        </button>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </>
        )}
      </section>
    </section>
  );
}