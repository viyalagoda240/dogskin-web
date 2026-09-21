import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authApi } from '../../api/client';
import { BusyButton, ErrorBox } from '../../components/ui';

export default function RegisterVet() {
  const navigate = useNavigate();
  const [f, setF] = useState({ full_name: '', email: '', password: '', confirm: '', phone: '', license_no: '', clinic_name: '', clinic_phone: '', clinic_address: '', specialization: '' });
  const [error, setError] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async () => {
    setError(null);
    if (f.password !== f.confirm) return setError({ friendly: 'Passwords do not match' });
    try {
      const { confirm, ...payload } = f;
      Object.keys(payload).forEach((k) => !payload[k] && delete payload[k]);
      await authApi.registerVet(payload);
      navigate('/verify?email=' + encodeURIComponent(f.email.trim()));
    } catch (e) { setError(e); }
  };

  return (
    <div className="center-page">
      <div className="card auth-card" style={{ maxWidth: 560 }}>
        <h1>Register as a veterinarian</h1>
        <p className="muted small">After verifying your email, an administrator checks your license before you can review cases.</p>
        <ErrorBox error={error} />
        <form onSubmit={(e) => { e.preventDefault(); submit(); }}>
          <div className="field"><label>Full name *</label><input value={f.full_name} onChange={set('full_name')} required /></div>
          <div className="field-row">
            <div className="field"><label>Email *</label><input type="email" value={f.email} onChange={set('email')} required /></div>
            <div className="field"><label>Phone</label><input value={f.phone} onChange={set('phone')} /></div>
          </div>
          <div className="field-row">
            <div className="field"><label>Password *</label><input type="password" value={f.password} onChange={set('password')} required />
              <span className="small muted">8+ characters, with a letter and a number</span></div>
            <div className="field"><label>Confirm password *</label><input type="password" value={f.confirm} onChange={set('confirm')} required /></div>
          </div>
          <div className="field-row">
            <div className="field"><label>Veterinary license number *</label><input value={f.license_no} onChange={set('license_no')} required /></div>
            <div className="field"><label>Specialization</label><input value={f.specialization} onChange={set('specialization')} placeholder="e.g. Dermatology" /></div>
          </div>
          <div className="field-row">
            <div className="field"><label>Clinic name</label><input value={f.clinic_name} onChange={set('clinic_name')} /></div>
            <div className="field"><label>Clinic phone</label><input value={f.clinic_phone} onChange={set('clinic_phone')} /></div>
          </div>
          <div className="field"><label>Clinic address</label><input value={f.clinic_address} onChange={set('clinic_address')} /></div>
          <BusyButton className="btn btn-block" onClick={submit}>Create account</BusyButton>
        </form>
        <p className="small" style={{ marginTop: 14 }}>Already registered? <Link to="/login">Sign in</Link></p>
      </div>
    </div>
  );
}
