import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import './RefreshNotification.css';

export default function RefreshNotification({ notice, onDismiss, placement = 'viewport' }) {
  useEffect(() => {
    if (!notice) return undefined;
    const timeout = setTimeout(onDismiss, 4000);
    return () => clearTimeout(timeout);
  }, [notice, onDismiss]);

  if (!notice) return null;

  const Icon = notice.type === 'error' ? AlertCircle : CheckCircle2;

  const notification = (
    <div
      className={`refresh-notification ${notice.type}${placement === 'hero' ? ' hero' : ''}`}
      role={notice.type === 'error' ? 'alert' : 'status'}
    >
      <Icon size={19} aria-hidden="true" />
      <span>{notice.message}</span>
      <button type="button" onClick={onDismiss} aria-label="Dismiss notification">
        <X size={16} aria-hidden="true" />
      </button>
    </div>
  );

  return placement === 'hero' ? notification : createPortal(notification, document.body);
}
