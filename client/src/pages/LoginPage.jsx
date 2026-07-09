import { useState } from 'react';
import { useAuth } from '../lib/AuthContext';

export default function LoginPage() {
  const { needsBootstrap, login, bootstrap } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (needsBootstrap) {
        await bootstrap(name, email, password);
      } else {
        await login(email, password);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div className="auth-brand">Roster</div>
        <div className="auth-sub">
          {needsBootstrap ? 'Create the first administrator account to get started.' : 'Sign in to your recruitment tracker.'}
        </div>
        <form className="auth-form" onSubmit={handleSubmit}>
          {error && <div className="auth-error">{error}</div>}
          {needsBootstrap && (
            <div className="field">
              <label>Full name</label>
              <input className="input" value={name} onChange={(e) => setName(e.target.value)} required autoFocus placeholder="Jordan Lee" />
            </div>
          )}
          <div className="field">
            <label>Email</label>
            <input
              className="input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoFocus={!needsBootstrap}
              placeholder="you@agency.com"
            />
          </div>
          <div className="field">
            <label>Password</label>
            <input
              className="input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              placeholder="At least 8 characters"
            />
          </div>
          <button className="btn btn-primary" type="submit" disabled={busy} style={{ justifyContent: 'center', marginTop: 6 }}>
            {busy ? 'Please wait…' : needsBootstrap ? 'Create admin account' : 'Sign in'}
          </button>
        </form>
        <div className="auth-footer">
          {needsBootstrap
            ? 'This becomes your admin account. You can invite recruiters afterward.'
            : 'New team members are added by an administrator.'}
        </div>
      </div>
    </div>
  );
}
