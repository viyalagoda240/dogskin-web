import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { authApi } from '../../api/client';
import { BusyButton, ErrorBox } from '../../components/ui';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);

  const submit = async () => {
    setError(null);
    try {
      await login(email.trim(), password);
    } catch (e) {
      if (e.code === 'EMAIL_NOT_VERIFIED') {
        try { await authApi.resendCode(email.trim()); } catch { /* ignore */ }
        navigate('/verify?email=' + encodeURIComponent(email.trim()));
        return;
      }
      setError(e);
    }
  };

  return (
    <div className="center-page">
      <div className="card auth-card">
        <h1>🐶 DogSkin Portal</h1>
        <p className="muted small">For veterinarians and administrators. Dog owners use the mobile app.</p>
        <ErrorBox error={error} />
        <form onSubmit={(e) => { e.preventDefault(); submit(); }}>
          <div className="field">
            <label>Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required />
          </div>
          <div className="field">
            <label>Password</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
          </div>
          <BusyButton className="btn btn-block" onClick={submit}>Sign in</BusyButton>
        </form>
        <div className="row" style={{ justifyContent: 'space-between', marginTop: 14 }}>
          <Link className="small" to="/forgot">Forgot password?</Link>
          <Link className="small" to="/register">Register as a vet</Link>
        </div>
      </div>
    </div>
  );
}
