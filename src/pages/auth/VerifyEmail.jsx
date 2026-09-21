import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { authApi, setTokens } from '../../api/client';
import { BusyButton, ErrorBox } from '../../components/ui';

export default function VerifyEmail() {
  const [params] = useSearchParams();
  const [email, setEmail] = useState(params.get('email') || '');
  const [code, setCode] = useState('');
  const [error, setError] = useState(null);
  const [cooldown, setCooldown] = useState(60);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const verify = async () => {
    setError(null);
    try {
      const r = await authApi.verifyEmail(email.trim(), code.trim());
      setTokens(r.access_token, r.refresh_token);
      window.location.href = '/'; // reload so the app picks up the new session
    } catch (e) { setError(e); }
  };

  const resend = async () => {
    setError(null);
    try { await authApi.resendCode(email.trim()); setCooldown(60); } catch (e) { setError(e); }
  };

  return (
    <div className="center-page">
      <div className="card auth-card">
        <h1>Verify your email</h1>
        <p className="muted small">Enter the 6-digit code we emailed you. Check the spam folder too.</p>
        <ErrorBox error={error} />
        <div className="field"><label>Email</label><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div className="field">
          <label>6-digit code</label>
          <input value={code} maxLength={6} inputMode="numeric" style={{ fontSize: 24, letterSpacing: 8, textAlign: 'center' }}
                 onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} />
        </div>
        <BusyButton className="btn btn-block" onClick={verify}>Verify</BusyButton>
        <div className="row" style={{ justifyContent: 'space-between', marginTop: 12 }}>
          <button className="btn-link" disabled={cooldown > 0} onClick={resend}>
            {cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend code'}
          </button>
          <Link className="small" to="/login">Back to sign in</Link>
        </div>
      </div>
    </div>
  );
}
