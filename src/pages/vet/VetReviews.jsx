import { Link } from 'react-router-dom';
import { vetApi } from '../../api/client';
import { fmtDateTime } from '../../api/format';
import { Chip, Empty, ErrorBox, Spinner, useAsync } from '../../components/ui';

const DECISION = {
  confirmed: ['Confirmed', '#2e7d32'],
  corrected: ['Corrected', '#ef6c00'],
  more_images_requested: ['Asked for photos', '#c62828'],
  visit_clinic: ['Clinic visit', '#c62828'],
};

export default function VetReviews() {
  const { data, loading, error, reload } = useAsync(() => vetApi.reviews(), []);
  const reviews = (data && data.reviews) || [];

  if (loading) return <Spinner />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;

  return (
    <>
      <h1>My reviews</h1>
      <p className="muted small">Everything you have reviewed, newest first</p>
      {reviews.length === 0 ? <Empty title="No reviews yet" message="Open the review queue to check your first case." /> : (
        <div className="card table-wrap">
          <table>
            <thead><tr><th>Date</th><th>Decision</th><th>AI said</th><th>Your diagnosis</th><th>Dog</th><th></th></tr></thead>
            <tbody>
              {reviews.map((r) => {
                const [label, color] = DECISION[r.decision] || [r.decision, '#607d8b'];
                return (
                  <tr key={r.id}>
                    <td>{fmtDateTime(r.created_at)}</td>
                    <td><Chip color={color}>{label}</Chip>{r.urgency && r.urgency !== 'routine' ? <> <Chip color="#c62828">{r.urgency}</Chip></> : null}</td>
                    <td>{r.predicted_disease || '-'}</td>
                    <td>{r.corrected_disease || <span className="muted">same</span>}</td>
                    <td>{r.dog_name || <span className="muted">Quick scan</span>}</td>
                    <td><Link className="btn-sm btn-outline" to={'/vet/cases/' + r.scan_id}>Open case</Link></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
