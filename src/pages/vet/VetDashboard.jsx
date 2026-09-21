import { Link } from 'react-router-dom';
import { vetApi } from '../../api/client';
import { Spinner, ErrorBox, useAsync } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';

export default function VetDashboard() {
  const { user, vetProfile } = useAuth();
  const approved = vetProfile && vetProfile.is_approved;
  const { data, loading, error, reload } = useAsync(() => (approved ? vetApi.stats() : Promise.resolve(null)), [approved]);

  if (!approved) {
    return (
      <>
        <h1>Welcome, {user.full_name}</h1>
        <div className="card"><p>Once an administrator approves your license, the review queue appears here.</p>
          <Link className="btn-link" to="/vet/profile">Complete my profile →</Link></div>
      </>
    );
  }
  if (loading) return <Spinner />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;

  const q = data.queue || {};
  const r = data.my_reviews || {};
  const n = (v) => Number(v || 0);

  return (
    <>
      <div className="page-head">
        <div><h1>Dashboard</h1><p className="muted small">Cases waiting for a veterinarian</p></div>
        <Link className="btn" to="/vet/queue">Open review queue</Link>
      </div>

      <div className="grid cols-4">
        <div className="stat"><b>{n(q.waiting)}</b><span>Unclaimed cases</span></div>
        <div className="stat"><b>{n(q.my_in_review)}</b><span>Claimed by me</span></div>
        <div className="stat"><b>{n(q.my_waiting_images)}</b><span>Waiting for owner photos</span></div>
        <div className="stat"><b>{n(q.uncertain_open)}</b><span>AI unsure (open)</span></div>
      </div>

      <h2 style={{ marginTop: 26 }}>My review history</h2>
      <div className="grid cols-4">
        <div className="stat"><b>{n(r.total)}</b><span>Reviews total</span></div>
        <div className="stat"><b>{n(r.today)}</b><span>Today</span></div>
        <div className="stat"><b>{n(r.confirmed)}</b><span>AI result confirmed</span></div>
        <div className="stat"><b>{n(r.corrected)}</b><span>AI result corrected</span></div>
      </div>
    </>
  );
}
