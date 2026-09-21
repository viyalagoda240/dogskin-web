import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { adminApi } from '../../api/client';
import { fmtDate } from '../../api/format';
import { BusyButton, Chip, Empty, ErrorBox, Modal, Spinner, Toast, useAsync } from '../../components/ui';

export default function AdminUsers() {
  const [params] = useSearchParams();
  const [filter, setFilter] = useState(params.get('pending') ? 'pending' : 'all');
  const [q, setQ] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [toast, setToast] = useState(null);

  const query = { q: q || undefined, limit: 100 };
  if (filter === 'vets') query.role = 'vet';
  if (filter === 'owners') query.role = 'owner';
  if (filter === 'pending') { query.role = 'vet'; query.pending_vets = 'true'; }
  if (filter === 'suspended') query.status = 'suspended';

  const { data, loading, error, reload } = useAsync(() => adminApi.users(query), [filter, q]);
  const users = (data && data.users) || [];

  const act = async (fn, message) => {
    try { await fn(); setToast({ message }); reload(); }
    catch (e) { setToast({ message: e.friendly || e.message, error: true }); }
  };

  return (
    <>
      <div className="page-head">
        <div><h1>Users & vets</h1><p className="muted small">{data ? data.total + ' accounts' : ''}</p></div>
        <div className="row">
          <input placeholder="Search name or email" value={q} onChange={(e) => setQ(e.target.value)} style={{ width: 230 }} />
          <button className="btn" onClick={() => setShowCreate(true)}>+ Create account</button>
        </div>
      </div>

      <div className="tabs">
        {[['all', 'All'], ['pending', 'Vets awaiting approval'], ['vets', 'Vets'], ['owners', 'Dog owners'], ['suspended', 'Suspended']].map(([v, l]) => (
          <button key={v} className={'tab' + (filter === v ? ' active' : '')} onClick={() => setFilter(v)}>{l}</button>
        ))}
      </div>

      {loading ? <Spinner /> : error ? <ErrorBox error={error} onRetry={reload} /> :
        users.length === 0 ? <Empty title="No accounts found" /> : (
        <div className="card table-wrap">
          <table>
            <thead><tr><th>Name</th><th>Role</th><th>Details</th><th>Joined</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td><b>{u.full_name}</b><div className="small muted">{u.email}{u.phone ? ' · ' + u.phone : ''}</div></td>
                  <td>{u.role === 'vet' ? 'Vet' : u.role === 'admin' ? 'Admin' : 'Owner'}</td>
                  <td className="small">
                    {u.role === 'vet'
                      ? <>License {u.license_no}{u.clinic_name ? ' · ' + u.clinic_name : ''}<br />
                         {u.vet_approved ? <Chip color="#2e7d32">approved</Chip> : <Chip color="#ef6c00">awaiting approval</Chip>}</>
                      : <>{u.dogs} dogs · {u.scans} scans</>}
                  </td>
                  <td className="small">{fmtDate(u.created_at)}{!u.email_verified_at && <div><Chip color="#ef6c00">email not verified</Chip></div>}</td>
                  <td>{u.status === 'active' ? <Chip color="#2e7d32">active</Chip> : <Chip color="#c62828">suspended</Chip>}</td>
                  <td>
                    <div className="row">
                      {u.role === 'vet' && (u.vet_approved
                        ? <BusyButton className="btn-outline btn-sm" onClick={() => act(() => adminApi.revokeVet(u.id), 'Approval revoked')}>Revoke</BusyButton>
                        : <BusyButton className="btn btn-sm" onClick={() => act(() => adminApi.approveVet(u.id), 'Vet approved')}>Approve</BusyButton>)}
                      {u.status === 'active'
                        ? <BusyButton className="btn-outline btn-sm" onClick={() => act(() => adminApi.setStatus(u.id, 'suspended'), 'Account suspended')}>Suspend</BusyButton>
                        : <BusyButton className="btn-outline btn-sm" onClick={() => act(() => adminApi.setStatus(u.id, 'active'), 'Account activated')}>Activate</BusyButton>}
                      <BusyButton className="btn-danger btn-sm"
                        onClick={() => window.confirm(`Delete ${u.full_name}? Their account is closed and anonymised.`) && act(() => adminApi.deleteUser(u.id), 'Account deleted')}>
                        Delete
                      </BusyButton>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showCreate && <CreateUserModal onClose={() => setShowCreate(false)} onDone={() => { setShowCreate(false); setToast({ message: 'Account created' }); reload(); }} />}
      <Toast toast={toast} onDone={() => setToast(null)} />
    </>
  );
}

function CreateUserModal({ onClose, onDone }) {
  const [f, setF] = useState({ role: 'vet', full_name: '', email: '', password: '', phone: '', license_no: '', clinic_name: '' });
  const [error, setError] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async () => {
    setError(null);
    try {
      const payload = { ...f };
      Object.keys(payload).forEach((k) => !payload[k] && delete payload[k]);
      await adminApi.createUser(payload);
      onDone();
    } catch (e) { setError(e); }
  };

  return (
    <Modal title="Create an account" onClose={onClose}>
      <p className="muted small">The account is created already verified, so no email code is needed.</p>
      <ErrorBox error={error} />
      <div className="field"><label>Role</label>
        <select value={f.role} onChange={set('role')}>
          <option value="vet">Vet (approved immediately)</option>
          <option value="admin">Admin</option>
          <option value="owner">Dog owner</option>
        </select></div>
      <div className="field"><label>Full name</label><input value={f.full_name} onChange={set('full_name')} /></div>
      <div className="field-row">
        <div className="field"><label>Email</label><input type="email" value={f.email} onChange={set('email')} /></div>
        <div className="field"><label>Phone</label><input value={f.phone} onChange={set('phone')} /></div>
      </div>
      <div className="field"><label>Password</label><input type="password" value={f.password} onChange={set('password')} />
        <span className="small muted">At least 8 characters</span></div>
      {f.role === 'vet' && (
        <div className="field-row">
          <div className="field"><label>License number</label><input value={f.license_no} onChange={set('license_no')} /></div>
          <div className="field"><label>Clinic name</label><input value={f.clinic_name} onChange={set('clinic_name')} /></div>
        </div>
      )}
      <BusyButton className="btn btn-block" onClick={submit}>Create account</BusyButton>
    </Modal>
  );
}
