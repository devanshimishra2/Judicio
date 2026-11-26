import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const DEMO = [
  { label: 'Lawyer - Asha Mehta', email: 'lawyer@firm.com' },
  { label: 'Client - Rohan Kapoor', email: 'client@example.com' },
  { label: 'Admin', email: 'admin@firm.com' }
];

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { login, loading } = useAuth();
  const navigate = useNavigate();

  async function submit(e) {
    e.preventDefault();
    setError('');
    const res = await login(email, password);
    if (res.success) navigate('/dashboard');
    else setError(res.error);
  }

  return (
    <div className="auth-wrap">
      <form className="auth-card" onSubmit={submit}>
        <h2>⚖️ LegalTech</h2>
        <p className="muted" style={{ marginTop: 0 }}>Sign in to manage cases, hearings and documents.</p>
        {error && <div className="error">{error}</div>}
        <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        <button className="btn" type="submit" disabled={loading}>{loading ? 'Signing in...' : 'Sign in'}</button>
        <p className="muted" style={{ textAlign: 'center' }}>New client? <Link to="/register">Create an account</Link></p>
        <div className="demo-box">
          Demo accounts (password: <b>password123</b>) - click to fill:
          {DEMO.map((d) => (
            <button type="button" key={d.email} onClick={() => { setEmail(d.email); setPassword('password123'); }}>
              {d.label} - {d.email}
            </button>
          ))}
        </div>
      </form>
    </div>
  );
}
