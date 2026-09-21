import { useState } from 'react';
import { authApi, vetApi } from '../../api/client';
import { BusyButton, ErrorBox, Spinner, Toast, useAsync } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';

export default function VetProfile() {
  const { user, refreshUser } = useAuth();
  const { data, loading, error, reload } = useAsync(() => vetApi.profile(), []);
  const [form, setForm] = useState(null);
  const [account, setAccount] = useState({ full_name: user.full_name, phone: user.phone || '' });
  const [pw, setPw] = useState({ current_password: '', new_password: '' });
  const [toast, setToast] = useState(null);
  const [err, setErr] = useState(null);

  if (loading) return <Spinner />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;

  const p = form || {
    clinic_name: data.profile?.clinic_name || '', clinic_phone: data.profile?.clinic_phone || '',
    clinic_address: data.profile?.clinic_address || '', specialization: data.profile?.specialization || '',
    bio: data.profile?.bio || '', show_contact: !!data.profile?.show_contact,
  };
  const set = (k) => (e) => setForm({ ...p, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const saveClinic = async () => {
    setErr(null);
    try { await vetApi.updateProfile(p); setToast({ message: 'Clinic details saved' }); reload(); }
    catch (e) { setErr(e); }
  };
  const saveAccount = async () => {
    setErr(null);
    try { await authApi.updateMe(account); await refreshUser(); setToast({ message: 'Profile saved' }); }
    catch (e) { setErr(e); }
  };
  const changePassword = async () => {
    setErr(null);
    try { await authApi.changePassword(pw.current_password, pw.new_password); setPw({ current_password: '', new_password: '' }); setToast({ message: 'Password changed' }); }
    catch (e) { setErr(e); }
  };

  return (
    <>
      <h1>My profile</h1>
      <ErrorBox error={err} />

      <div className="card">
        <h2>Clinic details</h2>
        <p className="muted small">License: <b>{data.profile?.license_no}</b> · {data.profile?.is_approved ? 'Approved ✅' : 'Waiting for admin approval'}</p>
        <div className="field-row">
          <div className="field"><label>Clinic name</label><input value={p.clinic_name} onChange={set('clinic_name')} /></div>
          <div className="field"><label>Clinic phone</label><input value={p.clinic_phone} onChange={set('clinic_phone')} /></div>
        </div>
        <div className="field"><label>Clinic address</label><input value={p.clinic_address} onChange={set('clinic_address')} /></div>
        <div className="field"><label>Specialization</label><input value={p.specialization} onChange={set('specialization')} /></div>
        <div className="field"><label>About you (shown to owners)</label><textarea value={p.bio} onChange={set('bio')} /></div>
        <label className="checkbox"><input type="checkbox" checked={p.show_contact} onChange={set('show_contact')} />
          Let dog owners see my clinic name and phone number</label>
        <div style={{ marginTop: 14 }}><BusyButton onClick={saveClinic}>Save clinic details</BusyButton></div>
      </div>

      <div className="card">
        <h2>Account</h2>
        <div className="field-row">
          <div className="field"><label>Full name</label><input value={account.full_name} onChange={(e) => setAccount({ ...account, full_name: e.target.value })} /></div>
          <div className="field"><label>Phone</label><input value={account.phone} onChange={(e) => setAccount({ ...account, phone: e.target.value })} /></div>
        </div>
        <div className="field"><label>Email</label><input value={user.email} disabled /></div>
        <BusyButton onClick={saveAccount}>Save account</BusyButton>
      </div>

      <div className="card">
        <h2>Change password</h2>
        <div className="field-row">
          <div className="field"><label>Current password</label><input type="password" value={pw.current_password} onChange={(e) => setPw({ ...pw, current_password: e.target.value })} /></div>
          <div className="field"><label>New password</label><input type="password" value={pw.new_password} onChange={(e) => setPw({ ...pw, new_password: e.target.value })} /></div>
        </div>
        <BusyButton onClick={changePassword}>Change password</BusyButton>
      </div>

      <Toast toast={toast} onDone={() => setToast(null)} />
    </>
  );
}
