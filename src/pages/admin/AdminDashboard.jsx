import { Link } from 'react-router-dom';
import { adminApi } from '../../api/client';
import { ErrorBox, Spinner, useAsync } from '../../components/ui';

export default function AdminDashboard() {
  const { data, loading, error, reload } = useAsync(() => adminApi.stats(), []);
  if (loading) return <Spinner />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;

  const { users = {}, scans = {}, reviews = {}, by_disease = [] } = data;
  const n = (v) => Number(v || 0);
  const agreement = reviews.model_agreement;
  const maxScans = Math.max(1, ...by_disease.map((d) => Number(d.scans || 0)));

  return (
    <>
      <div className="page-head">
        <div><h1>Admin dashboard</h1><p className="muted small">System overview</p></div>
        <button className="btn-outline" onClick={reload}>Refresh</button>
      </div>

      {n(users.vets_waiting_approval) > 0 && (
        <div className="alert alert-info">
          {n(users.vets_waiting_approval)} vet account(s) waiting for approval. <Link to="/admin/users?pending=1">Review them →</Link>
        </div>
      )}

      <div className="grid cols-4">
        <div className="stat"><b>{n(users.owners)}</b><span>Dog owners</span></div>
        <div className="stat"><b>{n(users.vets)}</b><span>Vets</span></div>
        <div className="stat"><b>{n(scans.total)}</b><span>Scans total</span></div>
        <div className="stat"><b>{n(scans.open_cases)}</b><span>Open cases</span></div>
      </div>

      <div className="grid cols-4" style={{ marginTop: 16 }}>
        <div className="stat"><b>{n(scans.today)}</b><span>Scans today</span></div>
        <div className="stat"><b>{n(scans.quick_scans)}</b><span>Quick scans (no dog)</span></div>
        <div className="stat"><b>{n(reviews.total)}</b><span>Vet reviews</span></div>
        <div className="stat">
          <b>{agreement == null ? '-' : Math.round(agreement * 100) + '%'}</b>
          <span>Vets agreed with the AI</span>
        </div>
      </div>

      <div className="card" style={{ marginTop: 22 }}>
        <h2>Scans per disease</h2>
        <p className="muted small">What the AI predicted, across all scans. Useful for your research report.</p>
        {by_disease.map((d) => (
          <div key={d.disease} style={{ marginBottom: 10 }}>
            <div className="row small" style={{ justifyContent: 'space-between' }}><span>{d.disease}</span><span>{n(d.scans)}</span></div>
            <div className="bar"><div style={{ width: Math.round((n(d.scans) / maxScans) * 100) + '%' }} /></div>
          </div>
        ))}
      </div>
    </>
  );
}
