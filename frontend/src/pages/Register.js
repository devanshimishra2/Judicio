import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const { register, loading } = useAuth();
  const navigate = useNavigate();
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError('');
    const res = await register(form);
    if (res.success) navigate('/dashboard');
    else setError(res.error);
  }

  return (
    <div className="auth-wrap">
      <form className="auth-card" onSubmit={submit}>
        <h2>Create client account</h2>
        <p className="muted" style={{ marginTop: 0 }}>Staff accounts are created by your firm administrator.</p>
        {error && <div className="error">{error}</div>}
        <input placeholder="Full name" value={form.name} onChange={set('name')} required />
        <input type="email" placeholder="Email" value={form.email} onChange={set('email')} required />
        <input type="password" placeholder="Password (min 8 characters)" value={form.password} onChange={set('password')} required minLength={8} />
        <button className="btn" type="submit" disabled={loading}>{loading ? 'Creating...' : 'Register'}</button>
        <p className="muted" style={{ textAlign: 'center' }}>Already registered? <Link to="/login">Sign in</Link></p>
      </form>
    </div>
  );
}
