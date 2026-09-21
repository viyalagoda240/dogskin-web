import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { fileUrl, publicApi, vetApi } from '../../api/client';
import { fmtDateTime, fmtPercent, pretty } from '../../api/format';
import { BusyButton, Chip, ErrorBox, Spinner, StatusChip, Toast, useAsync } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';

const DECISIONS = [
  ['confirmed', 'Confirm the AI result', 'The disease the app predicted is correct.'],
  ['corrected', 'Correct the diagnosis', 'Choose the right disease; the app advice is replaced.'],
  ['more_images_requested', 'Ask for more photos', 'Tell the owner exactly what you need to see.'],
  ['visit_clinic', 'Recommend a clinic visit', 'Closes the case with your advice.'],
];

export default function VetCase() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data, loading, error, reload, setData } = useAsync(() => vetApi.scan(id), [id]);
  const [toast, setToast] = useState(null);
  const [formError, setFormError] = useState(null);
  const [zoom, setZoom] = useState(null);
  const diseases = useAsync(() => publicApi.diseases(), []);

  const [f, setF] = useState({
    decision: 'confirmed', corrected_disease_code: '', affected_area_percent: '', severity_level: '',
    urgency: 'routine', opinion: '', custom_instructions: '', image_request_message: '', withdraw: [],
  });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  if (loading) return <Spinner />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;

  const { scan, dog, owner, images = [], instructions = [], reviews = [], image_requests = [], dog_history = [] } = data;
  const mine = scan.assigned_vet_id === user.id;
  const claimedByOther = scan.assigned_vet_id && !mine;
  const openRequests = image_requests.filter((r) => r.status === 'open');

  const claim = async () => {
    try { setData(await vetApi.claim(id)); setToast({ message: 'Case claimed. Other vets can no longer take it.' }); }
    catch (e) { setToast({ message: (e.friendly || e.message), error: true }); }
  };
  const release = async () => {
    try { await vetApi.release(id); setToast({ message: 'Case returned to the queue' }); reload(); }
    catch (e) { setToast({ message: (e.friendly || e.message), error: true }); }
  };

  const submitReview = async () => {
    setFormError(null);
    const payload = { decision: f.decision, urgency: f.urgency, opinion: f.opinion.trim() };
    if (f.decision === 'corrected') payload.corrected_disease_code = f.corrected_disease_code;
    if (f.decision === 'more_images_requested') payload.image_request_message = f.image_request_message.trim();
    if (f.affected_area_percent !== '') payload.affected_area_percent = Number(f.affected_area_percent);
    if (f.severity_level) payload.severity_level = f.severity_level;
    if (f.custom_instructions.trim()) payload.custom_instructions = f.custom_instructions.trim();
    if (f.withdraw.length) payload.withdraw_instruction_ids = f.withdraw;
    try {
      setData(await vetApi.review(id, payload));
      setF({ ...f, opinion: '', custom_instructions: '', image_request_message: '', withdraw: [] });
      setToast({ message: 'Review sent to the owner' });
    } catch (e) { setFormError(e); }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <Link className="small" to="/vet/queue">← Back to queue</Link>
          <h1>Case #{scan.id}</h1>
          <p className="muted small">{fmtDateTime(scan.created_at)} · {dog ? dog.name : 'Quick scan (no dog profile)'}</p>
        </div>
        <div className="row">
          <StatusChip status={scan.status} />
          {claimedByOther
            ? <Chip color="#c62828">Claimed by {scan.assigned_vet_name}</Chip>
            : mine
              ? <BusyButton className="btn-outline" onClick={release}>Release case</BusyButton>
              : <BusyButton onClick={claim}>Claim this case</BusyButton>}
        </div>
      </div>

      {openRequests.length > 0 && (
        <div className="alert alert-info">Waiting for the owner to upload: “{openRequests[0].message}”</div>
      )}

      <div className="grid cols-2">
        {/* ---------------- left: the case ---------------- */}
        <div>
          <div className="card">
            <h2>Photos ({images.length})</h2>
            <div className="gallery">
              {images.map((img) => (
                <img key={img.id} src={fileUrl(img.image_url)} alt="" onClick={() => setZoom(fileUrl(img.image_url))} />
              ))}
            </div>
          </div>

          <div className="card">
            <h2>AI result</h2>
            <p style={{ fontSize: 20, fontWeight: 700, margin: '4px 0' }}>{scan.predicted_disease || '-'}</p>
            {(scan.top_predictions || []).map((p) => (
              <div key={p.code} style={{ marginBottom: 8 }}>
                <div className="row small" style={{ justifyContent: 'space-between' }}>
                  <span>{pretty(p.code)}</span><span>{fmtPercent(p.p)}</span>
                </div>
                <div className="bar"><div style={{ width: Math.round(p.p * 100) + '%' }} /></div>
              </div>
            ))}
            {scan.is_uncertain ? <Chip color="#ef6c00">AI was not confident</Chip> : null}
            {scan.final_disease ? <p className="small">Current diagnosis after review: <b>{scan.final_disease}</b></p> : null}
          </div>

          <div className="card">
            <h2>Owner's information</h2>
            <table>
              <tbody>
                <tr><td className="muted">Owner</td><td>{owner?.full_name}<div className="small muted">{owner?.email}{owner?.phone ? ' · ' + owner.phone : ''}</div></td></tr>
                <tr><td className="muted">Dog</td><td>{dog ? `${dog.name}${dog.breed ? ' · ' + dog.breed : ''}${dog.sex !== 'unknown' ? ' · ' + dog.sex : ''}${dog.weight_kg ? ' · ' + dog.weight_kg + ' kg' : ''}` : 'No dog profile'}</td></tr>
                {dog?.date_of_birth && <tr><td className="muted">Born</td><td>{new Date(dog.date_of_birth).toLocaleDateString()}</td></tr>}
                {dog?.notes && <tr><td className="muted">Dog notes</td><td>{dog.notes}</td></tr>}
                <tr><td className="muted">Body area</td><td>{scan.body_area || '-'}</td></tr>
                <tr><td className="muted">Owner's severity</td><td>{scan.severity_level ? pretty(scan.severity_level) + (scan.severity_source === 'vet' ? ' (set by vet)' : ' (owner estimate)') : '-'}</td></tr>
                <tr><td className="muted">Affected area</td><td>{scan.affected_area_percent != null ? Math.round(scan.affected_area_percent) + '%' : '-'}</td></tr>
                <tr><td className="muted">Owner's notes</td><td>{scan.owner_notes || '-'}</td></tr>
              </tbody>
            </table>
          </div>

          {dog_history.length > 0 && (
            <div className="card">
              <h2>This dog's history ({dog_history.length})</h2>
              <table>
                <tbody>
                  {dog_history.map((h) => (
                    <tr key={h.scan_id}>
                      <td style={{ width: 54 }}>{h.thumbnail_url && <img src={fileUrl(h.thumbnail_url)} alt="" style={{ width: 44, height: 44, objectFit: 'cover', borderRadius: 6 }} />}</td>
                      <td>{h.disease || '-'}<div className="small muted">{fmtDateTime(h.created_at)}</div></td>
                      <td className="small">{h.affected_area_percent != null ? Math.round(h.affected_area_percent) + '%' : ''} {h.severity_level ? pretty(h.severity_level) : ''}</td>
                      <td><Link className="btn-sm btn-outline" to={'/vet/cases/' + h.scan_id}>Open</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <MessagePanel scanId={id} canWrite={mine || reviews.some((r) => r.vet_id === user.id)} userId={user.id} />
        </div>

        {/* ---------------- right: review form ---------------- */}
        <div>
          <div className="card">
            <h2>Your review</h2>
            {claimedByOther ? (
              <p className="muted">Another vet ({scan.assigned_vet_name}) is reviewing this case.</p>
            ) : !mine ? (
              <p className="muted">Claim the case to write a review.</p>
            ) : (
              <>
                <ErrorBox error={formError} />
                <div className="field">
                  <label>Decision</label>
                  {DECISIONS.map(([value, label, help]) => (
                    <label key={value} className="checkbox" style={{ alignItems: 'flex-start', marginBottom: 8 }}>
                      <input type="radio" name="decision" checked={f.decision === value} onChange={() => setF({ ...f, decision: value })} />
                      <span>{label}<br /><span className="small muted">{help}</span></span>
                    </label>
                  ))}
                </div>

                {f.decision === 'corrected' && (
                  <div className="field">
                    <label>Correct disease *</label>
                    <select value={f.corrected_disease_code} onChange={set('corrected_disease_code')}>
                      <option value="">Choose…</option>
                      {((diseases.data && diseases.data.diseases) || [])
                        .filter((d) => d.code !== scan.predicted_code)
                        .map((d) => <option key={d.code} value={d.code}>{d.display_name}</option>)}
                    </select>
                  </div>
                )}

                {f.decision === 'more_images_requested' && (
                  <div className="field">
                    <label>What photos do you need? *</label>
                    <input value={f.image_request_message} onChange={set('image_request_message')}
                           placeholder="e.g. Close-up of the ear in daylight, and one of the belly" />
                  </div>
                )}

                <div className="field-row">
                  <div className="field">
                    <label>Affected area (%)</label>
                    <input type="number" min="0" max="100" value={f.affected_area_percent} onChange={set('affected_area_percent')} placeholder="e.g. 15" />
                  </div>
                  <div className="field">
                    <label>Severity</label>
                    <select value={f.severity_level} onChange={set('severity_level')}>
                      <option value="">Not set</option>
                      <option value="mild">Mild</option>
                      <option value="moderate">Moderate</option>
                      <option value="severe">Severe</option>
                    </select>
                  </div>
                  <div className="field">
                    <label>Urgency</label>
                    <select value={f.urgency} onChange={set('urgency')}>
                      <option value="routine">Routine</option>
                      <option value="soon">See a vet soon</option>
                      <option value="urgent">Urgent</option>
                    </select>
                  </div>
                </div>

                <div className="field">
                  <label>Your opinion for the owner *</label>
                  <textarea value={f.opinion} onChange={set('opinion')} placeholder="What you see, what it means, what the owner should do." />
                </div>

                <div className="field">
                  <label>Extra instructions (optional)</label>
                  <textarea value={f.custom_instructions} onChange={set('custom_instructions')} placeholder="Shown to the owner as instructions from you." />
                </div>

                {instructions.filter((i) => i.source === 'app' && !i.is_withdrawn).length > 0 && (
                  <div className="field">
                    <label>App instructions that do not apply</label>
                    {instructions.filter((i) => i.source === 'app' && !i.is_withdrawn).map((i) => (
                      <label key={i.id} className="checkbox" style={{ marginBottom: 6 }}>
                        <input type="checkbox" checked={f.withdraw.includes(i.id)}
                               onChange={(e) => setF({ ...f, withdraw: e.target.checked ? [...f.withdraw, i.id] : f.withdraw.filter((x) => x !== i.id) })} />
                        <span className="small">{i.title}</span>
                      </label>
                    ))}
                    <span className="small muted">Ticked items are crossed out in the owner's app.</span>
                  </div>
                )}

                <BusyButton className="btn btn-block" onClick={submitReview} disabled={f.opinion.trim().length < 5}>
                  Send review to owner
                </BusyButton>
              </>
            )}
          </div>

          <div className="card">
            <h2>Instructions the owner sees</h2>
            {instructions.length === 0 ? <p className="muted small">None yet.</p> : instructions.map((i) => (
              <div key={i.id} style={{ marginBottom: 12, opacity: i.is_withdrawn ? 0.5 : 1 }}>
                <b style={{ textDecoration: i.is_withdrawn ? 'line-through' : 'none' }}>{i.title}</b>
                {i.source === 'vet' ? <> <Chip color="#0e7c7b">from a vet</Chip></> : null}
                <p className="small" style={{ margin: '4px 0' }}>{i.content}</p>
              </div>
            ))}
          </div>

          {reviews.length > 0 && (
            <div className="card">
              <h2>Review history</h2>
              {reviews.slice().reverse().map((r) => (
                <div key={r.id} style={{ borderBottom: '1px solid var(--border)', paddingBottom: 10, marginBottom: 10 }}>
                  <div className="row" style={{ justifyContent: 'space-between' }}>
                    <b>{pretty(r.decision)}</b><span className="small muted">{fmtDateTime(r.created_at)}</span>
                  </div>
                  <div className="small muted">{r.vet_name}{r.corrected_disease ? ' → ' + r.corrected_disease : ''}</div>
                  <p className="small">{r.opinion}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {zoom && (
        <div className="modal-backdrop" onClick={() => setZoom(null)}>
          <img src={zoom} alt="" style={{ maxWidth: '92vw', maxHeight: '92vh', borderRadius: 10 }} />
        </div>
      )}
      <Toast toast={toast} onDone={() => setToast(null)} />
    </>
  );
}

function MessagePanel({ scanId, canWrite, userId }) {
  const { data, loading, error, reload } = useAsync(() => vetApi.messages(scanId).catch(() => ({ messages: [] })), [scanId]);
  const [text, setText] = useState('');
  const messages = (data && data.messages) || [];

  const send = async () => {
    if (!text.trim()) return;
    await vetApi.sendMessage(scanId, text.trim());
    setText('');
    reload();
  };

  return (
    <div className="card">
      <div className="page-head"><h2 style={{ margin: 0 }}>Messages with the owner</h2>
        <button className="btn-link" onClick={reload}>Refresh</button></div>
      {loading ? <Spinner /> : error ? <ErrorBox error={error} onRetry={reload} /> : (
        <>
          {messages.length === 0 && <p className="muted small">No messages yet.</p>}
          {messages.map((m) => (
            <div key={m.id} className={'msg ' + (m.sender_id === userId ? 'mine' : 'theirs')}>
              {m.sender_id !== userId && <div className="small" style={{ fontWeight: 600 }}>{m.sender_name}</div>}
              {m.body}
              <div className="small" style={{ opacity: .7 }}>{fmtDateTime(m.created_at)}</div>
            </div>
          ))}
          {canWrite ? (
            <div className="row" style={{ marginTop: 10 }}>
              <input style={{ flex: 1 }} value={text} placeholder="Write a message to the owner…"
                     onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} />
              <BusyButton onClick={send}>Send</BusyButton>
            </div>
          ) : <p className="small muted">Claim the case to message the owner.</p>}
        </>
      )}
    </div>
  );
}
