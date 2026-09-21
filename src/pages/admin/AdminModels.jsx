import { useState } from 'react';
import { adminApi } from '../../api/client';
import { fmtDate } from '../../api/format';
import { BusyButton, Chip, ErrorBox, Modal, Spinner, Toast, useAsync } from '../../components/ui';

export default function AdminModels() {
  const { data, loading, error, reload } = useAsync(() => adminApi.models(), []);
  const diseases = useAsync(() => adminApi.diseases(), []);
  const [showNew, setShowNew] = useState(false);
  const [toast, setToast] = useState(null);
  const models = (data && data.models) || [];

  const activate = async (m) => {
    try { await adminApi.activateModel(m.id); setToast({ message: 'Model activated' }); reload(); }
    catch (e) { setToast({ message: e.friendly || e.message, error: true }); }
  };

  if (loading) return <Spinner />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;

  return (
    <>
      <div className="page-head">
        <div><h1>Model versions</h1>
          <p className="muted small">The active version decides the confidence threshold the app uses for “not sure”.</p></div>
        <button className="btn" onClick={() => setShowNew(true)}>+ Register model</button>
      </div>

      <div className="card table-wrap">
        <table>
          <thead><tr><th>Version</th><th>Backbone</th><th>Classes</th><th>Threshold</th><th>Metrics</th><th>Released</th><th></th></tr></thead>
          <tbody>
            {models.map((m) => (
              <tr key={m.id}>
                <td><b>{m.version}</b> {m.is_active ? <Chip color="#2e7d32">active</Chip> : null}</td>
                <td className="small">{m.backbone || '-'}</td>
                <td className="small">{(m.classes || []).length} classes<div className="muted">{(m.classes || []).join(', ')}</div></td>
                <td>{Math.round(Number(m.confidence_threshold) * 100)}%</td>
                <td className="small">{m.metrics ? Object.entries(m.metrics).map(([k, v]) => `${k}: ${v}`).join(' · ') : '-'}</td>
                <td className="small">{fmtDate(m.released_at)}</td>
                <td>{!m.is_active && <BusyButton className="btn-outline btn-sm" onClick={() => activate(m)}>Activate</BusyButton>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showNew && <ModelModal diseases={(diseases.data && diseases.data.diseases) || []} onClose={() => setShowNew(false)}
        onSaved={() => { setShowNew(false); setToast({ message: 'Model registered' }); reload(); }} />}
      <Toast toast={toast} onDone={() => setToast(null)} />
    </>
  );
}

function ModelModal({ diseases, onClose, onSaved }) {
  const [f, setF] = useState({ version: '', backbone: 'efficientnetb0', threshold: 60, activate: true, macro_f1: '', accuracy: '' });
  const [classes, setClasses] = useState([]);
  const [error, setError] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const submit = async () => {
    setError(null);
    const metrics = {};
    if (f.macro_f1) metrics.test_macro_f1 = Number(f.macro_f1);
    if (f.accuracy) metrics.test_accuracy = Number(f.accuracy);
    try {
      await adminApi.createModel({
        version: f.version.trim(), backbone: f.backbone.trim() || undefined, classes,
        metrics: Object.keys(metrics).length ? metrics : undefined,
        confidence_threshold: Number(f.threshold) / 100, activate: f.activate,
      });
      onSaved();
    } catch (e) { setError(e); }
  };

  return (
    <Modal title="Register a model version" onClose={onClose} wide>
      <p className="muted small">Tick the classes in the same order as the model's labels.txt. Every class must exist as a disease.</p>
      <ErrorBox error={error} />
      <div className="field-row">
        <div className="field"><label>Version name</label><input value={f.version} onChange={set('version')} placeholder="e.g. effb0-v2" /></div>
        <div className="field"><label>Backbone</label><input value={f.backbone} onChange={set('backbone')} /></div>
        <div className="field"><label>“Not sure” below (%)</label><input type="number" min="0" max="100" value={f.threshold} onChange={set('threshold')} /></div>
      </div>
      <div className="field-row">
        <div className="field"><label>Test macro F1</label><input value={f.macro_f1} onChange={set('macro_f1')} placeholder="0.82" /></div>
        <div className="field"><label>Test accuracy</label><input value={f.accuracy} onChange={set('accuracy')} placeholder="0.84" /></div>
      </div>
      <div className="field">
        <label>Classes ({classes.length} selected)</label>
        {diseases.map((d) => (
          <label key={d.id} className="checkbox" style={{ marginBottom: 4 }}>
            <input type="checkbox" checked={classes.includes(d.code)}
                   onChange={(e) => setClasses(e.target.checked ? [...classes, d.code] : classes.filter((c) => c !== d.code))} />
            <span className="small"><code>{d.code}</code> — {d.display_name}</span>
          </label>
        ))}
      </div>
      <label className="checkbox"><input type="checkbox" checked={f.activate} onChange={set('activate')} /> Make this the active model</label>
      <div style={{ marginTop: 16 }}>
        <BusyButton className="btn btn-block" onClick={submit} disabled={!f.version.trim() || classes.length < 2}>Register</BusyButton>
      </div>
    </Modal>
  );
}
