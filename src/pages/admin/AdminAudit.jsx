import { adminApi } from '../../api/client';
import { fmtDateTime, pretty } from '../../api/format';
import { Empty, ErrorBox, Spinner, useAsync } from '../../components/ui';

export default function AdminAudit() {
  const { data, loading, error, reload } = useAsync(() => adminApi.auditLogs(), []);
  const logs = (data && data.logs) || [];

  if (loading) return <Spinner />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;

  return (
    <>
      <div className="page-head">
        <div><h1>Activity log</h1><p className="muted small">Every admin action, newest first</p></div>
        <button className="btn-outline" onClick={reload}>Refresh</button>
      </div>

      {logs.length === 0 ? <Empty title="No activity yet" /> : (
        <div className="card table-wrap">
          <table>
            <thead><tr><th>When</th><th>Admin</th><th>Action</th><th>Target</th><th>Details</th></tr></thead>
            <tbody>
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="small">{fmtDateTime(l.created_at)}</td>
                  <td>{l.actor_name || <span className="muted">deleted user</span>}</td>
                  <td>{pretty(l.action.replace('.', ' '))}</td>
                  <td className="small">{l.entity_type}{l.entity_id ? ' #' + l.entity_id : ''}</td>
                  <td className="small muted">{l.details ? JSON.stringify(l.details) : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
