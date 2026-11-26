import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api, { errorMessage } from '../services/api';
import StatusBadge, { STATUS_LABELS } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';

const EMPTY = { case_number: '', title: '', case_type: 'civil', court: '', jurisdiction: '', description: '', filed_date: '', client_id: '', lead_lawyer_id: '' };

export default function CaseList() {
  const { user } = useAuth();
  const canCreate = ['admin', 'partner', 'lawyer'].includes(user.role);
  const [cases, setCases] = useState([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [clients, setClients] = useState([]);
  const [lawyers, setLawyers] = useState([]);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const { data } = await api.get('/cases', { params: { search, status } });
    setCases(data);
  }, [search, status]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!canCreate) return;
    Promise.all([api.get('/auth/users', { params: { role: 'client' } }), api.get('/auth/users', { params: { role: 'lawyer' } })])
      .then(([c, l]) => {
        setClients(c.data);
        setLawyers(l.data);
        setForm((f) => ({ ...f, lead_lawyer_id: user.role === 'lawyer' ? user.id : f.lead_lawyer_id }));
      });
  }, [canCreate, user]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function create(e) {
    e.preventDefault();
    setError('');
    try {
      await api.post('/cases', form);
      setShowForm(false);
      setForm({ ...EMPTY, lead_lawyer_id: user.role === 'lawyer' ? user.id : '' });
      load();
    } catch (err) {
      setError(errorMessage(err, 'Failed to create case'));
    }
  }

  return (
    <div className="page">
      <div className="page-head">
        <div><h2>Cases</h2><div className="muted">{cases.length} matching</div></div>
        {canCreate && <button className="btn" onClick={() => setShowForm((s) => !s)}>{showForm ? 'Cancel' : '+ New case'}</button>}
      </div>

      {showForm && (
        <form className="card" style={{ marginTop: 16 }} onSubmit={create}>
          {error && <div className="error">{error}</div>}
          <div className="form-grid">
            <input required placeholder="Case number (e.g. CIV-2026-050)" value={form.case_number} onChange={set('case_number')} />
            <input required placeholder="Title" value={form.title} onChange={set('title')} />
            <select value={form.case_type} onChange={set('case_type')}>
              {['civil', 'criminal', 'family', 'corporate', 'tax', 'other'].map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            <input type="date" value={form.filed_date} onChange={set('filed_date')} />
            <input placeholder="Court" value={form.court} onChange={set('court')} />
            <input placeholder="Jurisdiction" value={form.jurisdiction} onChange={set('jurisdiction')} />
            <select required value={form.client_id} onChange={set('client_id')}>
              <option value="">Select client...</option>
              {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select required value={form.lead_lawyer_id} onChange={set('lead_lawyer_id')}>
              <option value="">Select lead lawyer...</option>
              {lawyers.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
            <textarea className="full" rows={3} placeholder="Description" value={form.description} onChange={set('description')} />
          </div>
          <button className="btn" style={{ marginTop: 12 }} type="submit">Create case</button>
        </form>
      )}

      <div className="inline-form" style={{ marginTop: 16 }}>
        <input style={{ flex: 1, minWidth: 200 }} placeholder="Search by title or case number..." value={search} onChange={(e) => setSearch(e.target.value)} />
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>

      <div className="card table-wrap">
        <table>
          <thead><tr><th>Case #</th><th>Title</th><th>Type</th><th>Court</th><th>Status</th><th>Lawyer</th><th>Client</th></tr></thead>
          <tbody>
            {cases.map((c) => (
              <tr key={c.id}>
                <td><Link to={`/cases/${c.id}`}>{c.case_number}</Link></td>
                <td>{c.title}</td>
                <td style={{ textTransform: 'capitalize' }}>{c.case_type || '-'}</td>
                <td>{c.court || '-'}</td>
                <td><StatusBadge status={c.status} /></td>
                <td>{c.leadLawyer.name}</td>
                <td>{c.client.name}</td>
              </tr>
            ))}
            {cases.length === 0 && <tr><td colSpan={7} className="muted">No cases found.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
