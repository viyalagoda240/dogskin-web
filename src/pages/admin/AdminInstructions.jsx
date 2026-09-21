import { useState } from 'react';
import { adminApi } from '../../api/client';
import { pretty } from '../../api/format';
import { BusyButton, Chip, Empty, ErrorBox, Modal, Spinner, Toast, useAsync } from '../../components/ui';

const CATEGORIES = ['first_aid', 'hygiene', 'home_care', 'medication', 'prevention', 'when_to_see_vet'];

export default function AdminInstructions() {
  const [diseaseId, setDiseaseId] = useState('');
  const [editing, setEditing] = useState(null); // instruction object or {} for new
  const [toast, setToast] = useState(null);
  const diseases = useAsync(() => adminApi.diseases(), []);
  const { data, loading, error, reload } = useAsync(() => adminApi.instructions(diseaseId ? { disease_id: diseaseId } : undefined), [diseaseId]);
  const list = (data && data.instructions) || [];

  const remove = async (i) => {
    if (!window.confirm(`Delete "${i.title}"? Past scans keep the copy owners already received.`)) return;
    try { await adminApi.deleteInstruction(i.id); setToast({ message: 'Instruction deleted' }); reload(); }
    catch (e) { setToast({ message: e.friendly || e.message, error: true }); }
  };

  const toggleActive = async (i) => {
    try { await adminApi.updateInstruction(i.id, { is_active: !i.is_active }); reload(); }
    catch (e) { setToast({ message: e.friendly || e.message, error: true }); }
  };

  return (
    <>
      <div className="page-head">
        <div><h1>Care instructions</h1>
          <p className="muted small">What the app shows owners after a scan. Medication is always hidden until a vet confirms the diagnosis.</p></div>
        <div className="row">
          <select value={diseaseId} onChange={(e) => setDiseaseId(e.target.value)} style={{ width: 220 }}>
            <option value="">All diseases</option>
            {((diseases.data && diseases.data.diseases) || []).map((d) => <option key={d.id} value={d.id}>{d.display_name}</option>)}
          </select>
          <button className="btn" onClick={() => setEditing({})}>+ Add instruction</button>
        </div>
      </div>

      <div className="alert alert-info small">
        Write these with a veterinarian, and keep them general. The app shows them before any vet has seen the case.
      </div>

      {loading ? <Spinner /> : error ? <ErrorBox error={error} onRetry={reload} /> :
        list.length === 0 ? <Empty title="No instructions yet" message="Add the first one for this disease." /> : (
        <div className="card table-wrap">
          <table>
            <thead><tr><th>Disease</th><th>Title & text</th><th>Category</th><th>Shown when</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {list.map((i) => (
                <tr key={i.id}>
                  <td><b>{i.disease}</b></td>
                  <td style={{ maxWidth: 420 }}><b>{i.title}</b><div className="small muted">{i.content}</div></td>
                  <td className="small">{pretty(i.category)}</td>
                  <td className="small">
                    {i.requires_vet_confirmation ? <Chip color="#ef6c00">after vet confirms</Chip> : <Chip color="#2e7d32">immediately</Chip>}
                    {i.severity_level ? <div className="small muted">{pretty(i.severity_level)} only</div> : null}
                  </td>
                  <td>{i.is_active ? 'Active' : <span className="muted">Off</span>}</td>
                  <td>
                    <div className="row">
                      <button className="btn-outline btn-sm" onClick={() => setEditing(i)}>Edit</button>
                      <button className="btn-outline btn-sm" onClick={() => toggleActive(i)}>{i.is_active ? 'Turn off' : 'Turn on'}</button>
                      <button className="btn-danger btn-sm" onClick={() => remove(i)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <InstructionModal
          instruction={editing}
          diseases={(diseases.data && diseases.data.diseases) || []}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); setToast({ message: 'Saved' }); reload(); }}
        />
      )}
      <Toast toast={toast} onDone={() => setToast(null)} />
    </>
  );
}

function InstructionModal({ instruction, diseases, onClose, onSaved }) {
  const isNew = !instruction.id;
  const [f, setF] = useState({
    disease_id: instruction.disease_id || (diseases[0] && diseases[0].id) || '',
    category: instruction.category || 'home_care',
    severity_level: instruction.severity_level || '',
    title: instruction.title || '',
    content: instruction.content || '',
    requires_vet_confirmation: !!instruction.requires_vet_confirmation,
    sort_order: instruction.sort_order ?? 0,
    is_active: instruction.is_active === undefined ? true : !!instruction.is_active,
  });
  const [error, setError] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const submit = async () => {
    setError(null);
    const payload = {
      disease_id: Number(f.disease_id), category: f.category, title: f.title.trim(), content: f.content.trim(),
      severity_level: f.severity_level || null, requires_vet_confirmation: f.requires_vet_confirmation,
      sort_order: Number(f.sort_order) || 0, is_active: f.is_active,
    };
    try {
      if (isNew) await adminApi.createInstruction(payload);
      else await adminApi.updateInstruction(instruction.id, payload);
      onSaved();
    } catch (e) { setError(e); }
  };

  return (
    <Modal title={isNew ? 'New instruction' : 'Edit instruction'} onClose={onClose} wide>
      <ErrorBox error={error} />
      <div className="field-row">
        <div className="field"><label>Disease</label>
          <select value={f.disease_id} onChange={set('disease_id')}>
            {diseases.map((d) => <option key={d.id} value={d.id}>{d.display_name}</option>)}
          </select></div>
        <div className="field"><label>Category</label>
          <select value={f.category} onChange={set('category')}>
            {CATEGORIES.map((c) => <option key={c} value={c}>{pretty(c)}</option>)}
          </select></div>
        <div className="field"><label>Only for severity</label>
          <select value={f.severity_level} onChange={set('severity_level')}>
            <option value="">Any severity</option>
            <option value="mild">Mild</option>
            <option value="moderate">Moderate</option>
            <option value="severe">Severe</option>
          </select></div>
      </div>
      <div className="field"><label>Title</label><input value={f.title} onChange={set('title')} placeholder="e.g. Keep the area clean and dry" /></div>
      <div className="field"><label>Instruction text</label><textarea value={f.content} onChange={set('content')} /></div>
      <div className="field-row">
        <div className="field"><label>Order</label><input type="number" value={f.sort_order} onChange={set('sort_order')} /></div>
      </div>
      <label className="checkbox"><input type="checkbox" checked={f.requires_vet_confirmation} onChange={set('requires_vet_confirmation')} />
        Only show after a vet confirms the diagnosis</label>
      {f.category === 'medication' && <p className="small muted">Medication instructions are always vet-confirmed, whatever this box says.</p>}
      <label className="checkbox" style={{ marginTop: 8 }}><input type="checkbox" checked={f.is_active} onChange={set('is_active')} /> Active</label>
      <div style={{ marginTop: 16 }}>
        <BusyButton className="btn btn-block" onClick={submit} disabled={!f.title.trim() || f.content.trim().length < 5}>Save</BusyButton>
      </div>
    </Modal>
  );
}
