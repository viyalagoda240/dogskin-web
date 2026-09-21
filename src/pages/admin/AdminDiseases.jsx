import { useState } from 'react';
import { adminApi } from '../../api/client';
import { BusyButton, Chip, ErrorBox, Modal, Spinner, Toast, useAsync } from '../../components/ui';

export default function AdminDiseases() {
  const { data, loading, error, reload } = useAsync(() => adminApi.diseases(), []);
  const [editing, setEditing] = useState(null);
  const [toast, setToast] = useState(null);
  const list = (data && data.diseases) || [];

  const toggle = async (d) => {
    try { await adminApi.updateDisease(d.id, { is_active: !d.is_active }); reload(); }
    catch (e) { setToast({ message: e.friendly || e.message, error: true }); }
  };

  if (loading) return <Spinner />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;

  return (
    <>
      <div className="page-head">
        <div><h1>Diseases</h1>
          <p className="muted small">The code must match a class name in the model's labels.txt, or scans with it are rejected.</p></div>
        <button className="btn" onClick={() => setEditing({})}>+ Add disease</button>
      </div>

      <div className="card table-wrap">
        <table>
          <thead><tr><th>Name</th><th>Model code</th><th>Spreads</th><th>Instructions</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {list.map((d) => (
              <tr key={d.id}>
                <td><b>{d.display_name}</b>{d.description ? <div className="small muted">{d.description}</div> : null}</td>
                <td><code className="small">{d.code}</code></td>
                <td className="small">
                  {d.is_contagious ? <Chip color="#ef6c00">to dogs</Chip> : null}{' '}
                  {d.is_zoonotic ? <Chip color="#c62828">to people</Chip> : null}
                  {!d.is_contagious && !d.is_zoonotic ? <span className="muted">no</span> : null}
                </td>
                <td>{d.active_instructions}</td>
                <td>{d.is_active ? <Chip color="#2e7d32">active</Chip> : <span className="muted">hidden</span>}</td>
                <td><div className="row">
                  <button className="btn-outline btn-sm" onClick={() => setEditing(d)}>Edit</button>
                  <button className="btn-outline btn-sm" onClick={() => toggle(d)}>{d.is_active ? 'Hide' : 'Show'}</button>
                </div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && <DiseaseModal disease={editing} onClose={() => setEditing(null)}
        onSaved={() => { setEditing(null); setToast({ message: 'Saved' }); reload(); }} />}
      <Toast toast={toast} onDone={() => setToast(null)} />
    </>
  );
}

function DiseaseModal({ disease, onClose, onSaved }) {
  const isNew = !disease.id;
  const [f, setF] = useState({
    code: disease.code || '', display_name: disease.display_name || '', description: disease.description || '',
    is_contagious: !!disease.is_contagious, is_zoonotic: !!disease.is_zoonotic,
    is_active: disease.is_active === undefined ? true : !!disease.is_active,
  });
  const [error, setError] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const submit = async () => {
    setError(null);
    try {
      if (isNew) await adminApi.createDisease({ ...f, code: f.code.trim().toLowerCase() });
      else { const { code, ...rest } = f; await adminApi.updateDisease(disease.id, rest); }
      onSaved();
    } catch (e) { setError(e); }
  };

  return (
    <Modal title={isNew ? 'New disease' : 'Edit disease'} onClose={onClose}>
      <ErrorBox error={error} />
      <div className="field"><label>Display name</label><input value={f.display_name} onChange={set('display_name')} /></div>
      <div className="field"><label>Model code</label>
        <input value={f.code} onChange={set('code')} disabled={!isNew} placeholder="e.g. bacterial_dermatosis" />
        <span className="small muted">Lowercase letters, numbers and underscores. Cannot be changed later.</span></div>
      <div className="field"><label>Description (shown in the app)</label><textarea value={f.description} onChange={set('description')} /></div>
      <label className="checkbox"><input type="checkbox" checked={f.is_contagious} onChange={set('is_contagious')} /> Contagious to other dogs</label>
      <label className="checkbox"><input type="checkbox" checked={f.is_zoonotic} onChange={set('is_zoonotic')} /> Can spread to people (app shows a warning)</label>
      <label className="checkbox"><input type="checkbox" checked={f.is_active} onChange={set('is_active')} /> Active</label>
      <div style={{ marginTop: 16 }}><BusyButton className="btn btn-block" onClick={submit}>Save</BusyButton></div>
    </Modal>
  );
}
