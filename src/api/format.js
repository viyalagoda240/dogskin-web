export const fmtDateTime = (d) => (d ? new Date(d).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '');
export const fmtDate = (d) => (d ? new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '');
export const fmtPercent = (v) => (v === null || v === undefined ? '-' : Math.round(v * 100) + '%');
export const pretty = (code) => (!code ? '' : code.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase()));

/** minutes/hours/days since a date, for the queue */
export function ago(d) {
  if (!d) return '';
  const mins = Math.max(0, Math.round((Date.now() - new Date(d).getTime()) / 60000));
  if (mins < 60) return mins + 'm ago';
  if (mins < 1440) return Math.round(mins / 60) + 'h ago';
  return Math.round(mins / 1440) + 'd ago';
}

export const STATUS_LABELS = {
  pending_review: 'Waiting for vet',
  in_review: 'In review',
  confirmed: 'Confirmed',
  corrected: 'Corrected',
  more_images_requested: 'Waiting for photos',
  closed: 'Closed',
};
