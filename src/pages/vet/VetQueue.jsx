import { useState } from 'react';
import { Link } from 'react-router-dom';
import { vetApi, fileUrl } from '../../api/client';
import { ago, fmtDateTime, fmtPercent } from '../../api/format';
import { Chip, Empty, ErrorBox, Spinner, StatusChip, useAsync } from '../../components/ui';

const FILTERS = [
  ['open', 'Open cases'],
  ['mine', 'Claimed by me'],
  ['waiting_images', 'Waiting for photos'],
  ['uncertain', 'AI unsure'],
];

export default function VetQueue() {
  const [filter, setFilter] = useState('open');
  const { data, loading, error, reload } = useAsync(() => vetApi.queue(filter), [filter]);
  const cases = (data && data.cases) || [];

  return (
    <>
      <div className="page-head">
        <div><h1>Review queue</h1><p className="muted small">Oldest cases first</p></div>
        <button className="btn-outline" onClick={reload}>Refresh</button>
      </div>

      <div className="tabs">
        {FILTERS.map(([value, label]) => (
          <button key={value} className={'tab' + (filter === value ? ' active' : '')} onClick={() => setFilter(value)}>{label}</button>
        ))}
      </div>

      {loading ? <Spinner /> : error ? <ErrorBox error={error} onRetry={reload} /> :
        cases.length === 0 ? <Empty title="Nothing here" message="No cases match this filter right now." /> : (
        <div className="card table-wrap">
          <table>
            <thead>
              <tr><th></th><th>AI result</th><th>Dog / owner</th><th>Waiting</th><th>Status</th><th></th></tr>
            </thead>
            <tbody>
              {cases.map((c) => (
                <tr key={c.scan_id}>
                  <td style={{ width: 70 }}>
                    {c.thumbnail_url
                      ? <img src={fileUrl(c.thumbnail_url)} alt="" style={{ width: 58, height: 58, objectFit: 'cover', borderRadius: 8 }} />
                      : <div style={{ width: 58, height: 58, background: 'var(--bg)', borderRadius: 8 }} />}
                  </td>
                  <td>
                    <b>{c.predicted_disease || 'Unknown'}</b>
                    <div className="small muted">
                      AI {fmtPercent(c.confidence)} sure {c.is_uncertain ? '· ' : ''}
                      {c.is_uncertain ? <Chip color="#ef6c00">unsure</Chip> : null}
                      {c.affected_area_percent != null ? ' · ' + Math.round(c.affected_area_percent) + '% affected' : ''}
                    </div>
                  </td>
                  <td>{c.dog_name || <span className="muted">Quick scan</span>}<div className="small muted">{c.owner_name}{c.breed ? ' · ' + c.breed : ''}</div></td>
                  <td title={fmtDateTime(c.created_at)}>{ago(c.created_at)}</td>
                  <td><StatusChip status={c.status} /></td>
                  <td><Link className="btn btn-sm" to={'/vet/cases/' + c.scan_id}>Open</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
