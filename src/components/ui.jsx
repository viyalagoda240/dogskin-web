import { useEffect, useState } from 'react';
import { STATUS_LABELS } from '../api/format';

export const Spinner = () => <div className="spinner" />;

export function ErrorBox({ error, onRetry }) {
  if (!error) return null;
  const msg = error.friendly || error.message || String(error);
  return (
    <div className="alert alert-error">
      {msg}
      {onRetry && <button className="btn-link" onClick={onRetry}>Try again</button>}
    </div>
  );
}

export const Empty = ({ title, message }) => (
  <div className="empty"><h3>{title}</h3>{message && <p className="small">{message}</p>}</div>
);

const STATUS_COLORS = {
  pending_review: '#607d8b', in_review: '#1565c0', confirmed: '#2e7d32',
  corrected: '#ef6c00', more_images_requested: '#c62828', closed: '#78909c',
};

export function StatusChip({ status }) {
  const c = STATUS_COLORS[status] || '#78909c';
  return <span className="chip" style={{ color: c, borderColor: c, background: c + '18' }}>{STATUS_LABELS[status] || status}</span>;
}

export function Chip({ children, color = '#607d8b' }) {
  return <span className="chip" style={{ color, borderColor: color, background: color + '18' }}>{children}</span>;
}

/** Button that shows "..." while its async action runs */
export function BusyButton({ onClick, children, className = 'btn', disabled, ...rest }) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      className={className}
      disabled={busy || disabled}
      onClick={async () => { setBusy(true); try { await onClick(); } finally { setBusy(false); } }}
      {...rest}
    >
      {busy ? '…' : children}
    </button>
  );
}

export function Modal({ title, onClose, children, wide }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" style={wide ? { maxWidth: 760 } : undefined} onClick={(e) => e.stopPropagation()}>
        <div className="page-head">
          <h2 style={{ margin: 0 }}>{title}</h2>
          <button className="btn-link" onClick={onClose}>✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

/** Small toast in the corner */
export function Toast({ toast, onDone }) {
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(onDone, 3500);
    return () => clearTimeout(t);
  }, [toast, onDone]);
  if (!toast) return null;
  return (
    <div style={{ position: 'fixed', bottom: 20, left: '50%', transform: 'translateX(-50%)', zIndex: 100 }}
         className={'alert ' + (toast.error ? 'alert-error' : 'alert-ok')}>
      {toast.message}
    </div>
  );
}

/** useAsync(fn, deps) -> { data, error, loading, reload, setData } */
export function useAsync(fn, deps = []) {
  const [state, setState] = useState({ loading: true, data: null, error: null });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: null }));
    fn()
      .then((data) => alive && setState({ loading: false, data, error: null }))
      .catch((error) => alive && setState({ loading: false, data: null, error }));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);
  return { ...state, reload: () => setTick((t) => t + 1), setData: (d) => setState({ loading: false, data: d, error: null }) };
}
