import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authApi } from '../../api/client';
import { BusyButton, ErrorBox } from '../../components/ui';

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [note, setNote] = useState(null);

  const send = async () => {
    setError(null);
    try { await authApi.forgotPassword(email.trim()); setStep(2); setNote('If this email has an account, a code has been sent.'); }
    catch (e) { setError(e); }
  };

  const reset = async () => {
    setError(null);
    try { await authApi.resetPassword(email.trim(), code.trim(), password); navigate('/login'); }
    catch (e) { setError(e); }
  };

  return (
    <div className="center-page">
      <div className="card auth-card">
        <h1>Reset password</h1>
        <ErrorBox error={error} />
        {note && <div className="alert alert-ok">{note}</div>}
        <div className="field"><label>Email</label>
          <input type="email" value={email} disabled={step === 2} onChange={(e) => setEmail(e.target.value)} /></div>
        {step === 1 ? (
          <BusyButton className="btn btn-block" onClick={send}>Send reset code</BusyButton>
        ) : (
          <>
            <div className="field"><label>6-digit code</label>
              <input value={code} maxLength={6} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} /></div>
            <div className="field"><label>New password</label>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
              <span className="small muted">8+ characters, with a letter and a number</span></div>
            <BusyButton className="btn btn-block" onClick={reset}>Change password</BusyButton>
            <button className="btn-link" onClick={send}>Send the code again</button>
          </>
        )}
        <p className="small" style={{ marginTop: 12 }}><Link to="/login">Back to sign in</Link></p>
      </div>
    </div>
  );
}
