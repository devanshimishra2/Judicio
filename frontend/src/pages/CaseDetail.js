import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import api, { errorMessage } from '../services/api';
import StatusBadge, { STATUS_LABELS } from '../components/StatusBadge';
import StatusTracker from '../components/StatusTracker';
import { useAuth } from '../context/AuthContext';
import { useCaseSocket } from '../hooks/useCaseSocket';

const upsert = (list, item) => (list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? { ...x, ...item } : x)) : [item, ...list]);
const fmt = (d) => new Date(d).toLocaleString();

export default function CaseDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const canManage = ['admin', 'partner', 'lawyer', 'paralegal'].includes(user.role);

  const [caseData, setCaseData] = useState(null);
  const [hearings, setHearings] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [messages, setMessages] = useState([]);
  const [history, setHistory] = useState([]);
  const [tab, setTab] = useState('overview');
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');

  const flash = useCallback((msg) => { setToast(msg); setTimeout(() => setToast(''), 3500); }, []);
  const loadHistory = useCallback(() => api.get(`/cases/${id}/status-history`).then((r) => setHistory(r.data)), [id]);

  useEffect(() => {
    Promise.all([
      api.get(`/cases/${id}`), api.get(`/hearings/case/${id}`), api.get(`/documents/case/${id}`),
      api.get(`/messages/case/${id}`), api.get(`/cases/${id}/status-history`)
    ])
      .then(([c, h, d, m, s]) => { setCaseData(c.data); setHearings(h.data); setDocuments(d.data); setMessages(m.data); setHistory(s.data); })
      .catch((err) => setError(errorMessage(err, 'Could not load case')));
  }, [id]);

  // Real-time: everything below updates without a page refresh
  useCaseSocket(id, {
    onStatusUpdated: (d) => {
      setCaseData((prev) => (prev ? { ...prev, status: d.new_status } : prev));
      loadHistory();
      flash(`Status changed to "${STATUS_LABELS[d.new_status]}" by ${d.changed_by.name}`);
    },
    onHearingCreated: (h) => { setHearings((p) => upsert(p, h)); flash('A hearing was scheduled'); },
    onHearingUpdated: (h) => { setHearings((p) => upsert(p, h)); flash('A hearing was updated'); },
    onDocumentUploaded: (d) => { setDocuments((p) => upsert(p, d)); flash(`New document: ${d.title}`); },
    onNewMessage: (m) => setMessages((p) => (p.some((x) => x.id === m.id) ? p : [...p, m]))
  });

  async function changeStatus(status) {
    try {
      const { data } = await api.patch(`/cases/${id}/status`, { status });
      setCaseData((prev) => ({ ...prev, status: data.status }));
      loadHistory();
    } catch (err) { setError(errorMessage(err)); }
  }

  if (error && !caseData) return <div className="page"><div className="error">{error}</div><Link to="/cases">Back to cases</Link></div>;
  if (!caseData) return <div className="page">Loading case...</div>;

  return (
    <div className="page">
      <Link to="/cases" className="muted">← All cases</Link>
      <div className="page-head" style={{ marginTop: 8 }}>
        <div>
          <h2>{caseData.title}</h2>
          <div className="muted">{caseData.case_number} · {caseData.court || 'Court n/a'} · {caseData.jurisdiction || '-'}</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <StatusBadge status={caseData.status} />
          <div style={{ marginTop: 6 }}><span className="live">Live</span></div>
        </div>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <StatusTracker status={caseData.status} />
        {canManage && (
          <div className="inline-form" style={{ marginTop: 14, marginBottom: 0 }}>
            <label className="muted">Update status:</label>
            <select value={caseData.status} onChange={(e) => changeStatus(e.target.value)}>
              {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
        )}
      </div>

      {error && <div className="error" style={{ marginTop: 12 }}>{error}</div>}

      <div className="tabs">
        {['overview', 'hearings', 'documents', 'messages'].map((t) => (
          <button key={t} className={`tab ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>
            {t[0].toUpperCase() + t.slice(1)}
            {t === 'hearings' && ` (${hearings.length})`}{t === 'documents' && ` (${documents.length})`}{t === 'messages' && ` (${messages.length})`}
          </button>
        ))}
      </div>

      <div className="panel">
        {tab === 'overview' && <Overview c={caseData} history={history} />}
        {tab === 'hearings' && <Hearings caseId={id} hearings={hearings} setHearings={setHearings} canManage={canManage} onError={setError} />}
        {tab === 'documents' && <Documents caseId={id} documents={documents} setDocuments={setDocuments} canManage={canManage} onError={setError} />}
        {tab === 'messages' && <Messages caseId={id} messages={messages} setMessages={setMessages} me={user} onError={setError} />}
      </div>

      {toast && <div className="toast">🔔 {toast}</div>}
    </div>
  );
}

function Overview({ c, history }) {
  return (
    <div className="form-grid" style={{ alignItems: 'start' }}>
      <div className="card">
        <h3 style={{ marginTop: 0 }}>Case details</h3>
        <p><b>Type:</b> <span style={{ textTransform: 'capitalize' }}>{c.case_type || '-'}</span></p>
        <p><b>Filed:</b> {c.filed_date || '-'}</p>
        <p><b>Lead lawyer:</b> {c.leadLawyer.name} <span className="muted">({c.leadLawyer.email})</span></p>
        <p><b>Client:</b> {c.client.name} <span className="muted">({c.client.email})</span></p>
        <p><b>Description:</b> {c.description || '-'}</p>
        {c.parties && c.parties.length > 0 && (
          <>
            <h4>Parties</h4>
            <ul className="list">
              {c.parties.map((p) => <li key={p.id}>{p.party_name}<span className="tag">{p.role.replace(/_/g, ' ')}</span></li>)}
            </ul>
          </>
        )}
      </div>
      <div className="card" style={{ marginTop: 0 }}>
        <h3 style={{ marginTop: 0 }}>Activity log <span className="muted">(audit trail)</span></h3>
        <ul className="timeline">
          {history.map((h) => (
            <li key={h.id}>
              <b>{h.old_status ? `${STATUS_LABELS[h.old_status]} → ${STATUS_LABELS[h.new_status]}` : 'Case created'}</b>
              {h.note && <span className="muted"> - {h.note}</span>}
              <div className="muted" style={{ fontSize: 12 }}>{h.changedByUser ? h.changedByUser.name : 'System'} · {fmt(h.created_at)}</div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Hearings({ caseId, hearings, setHearings, canManage, onError }) {
  const blank = { hearing_date: '', hearing_time: '', court_room: '', judge_name: '', purpose: '' };
  const [form, setForm] = useState(blank);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function add(e) {
    e.preventDefault();
    try {
      const { data } = await api.post('/hearings', { case_id: caseId, ...form });
      setHearings((p) => upsert(p, data));
      setForm(blank);
    } catch (err) { onError(errorMessage(err)); }
  }

  return (
    <div className="card">
      {canManage && (
        <form className="inline-form" onSubmit={add}>
          <input type="date" required value={form.hearing_date} onChange={set('hearing_date')} />
          <input type="time" value={form.hearing_time} onChange={set('hearing_time')} />
          <input placeholder="Court room" value={form.court_room} onChange={set('court_room')} />
          <input placeholder="Judge" value={form.judge_name} onChange={set('judge_name')} />
          <input placeholder="Purpose" value={form.purpose} onChange={set('purpose')} />
          <button className="btn" type="submit">Schedule hearing</button>
        </form>
      )}
      <ul className="list">
        {hearings.map((h) => <HearingItem key={h.id} h={h} canManage={canManage} setHearings={setHearings} onError={onError} />)}
        {hearings.length === 0 && <li className="muted">No hearings yet.</li>}
      </ul>
    </div>
  );
}

function HearingItem({ h, canManage, setHearings, onError }) {
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ status: 'completed', outcome: '', next_hearing_date: '' });

  async function save(e) {
    e.preventDefault();
    try {
      const { data } = await api.put(`/hearings/${h.id}`, f);
      setHearings((p) => upsert(p, data));
      setOpen(false);
    } catch (err) { onError(errorMessage(err)); }
  }

  return (
    <li>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
        <div>
          <b>{h.hearing_date}</b> {h.hearing_time && `at ${h.hearing_time}`} - {h.purpose || 'Hearing'}
          <div className="muted">{[h.court_room, h.judge_name && `Judge ${h.judge_name}`].filter(Boolean).join(' · ')}</div>
          {h.outcome && <div style={{ marginTop: 4 }}><b>Outcome:</b> {h.outcome}</div>}
        </div>
        <div>
          <span className="tag" style={{ textTransform: 'capitalize' }}>{h.status}</span>
          {canManage && h.status === 'scheduled' && <button className="btn btn-ghost btn-sm" onClick={() => setOpen(!open)}>Log outcome</button>}
        </div>
      </div>
      {open && (
        <form className="inline-form" style={{ marginTop: 10 }} onSubmit={save}>
          <select value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}>
            <option value="completed">Completed</option>
            <option value="adjourned">Adjourned</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <input style={{ flex: 1, minWidth: 180 }} placeholder="Outcome / order passed" value={f.outcome} onChange={(e) => setF({ ...f, outcome: e.target.value })} />
          {f.status === 'adjourned' && <input type="date" required value={f.next_hearing_date} onChange={(e) => setF({ ...f, next_hearing_date: e.target.value })} />}
          <button className="btn btn-sm" type="submit">Save</button>
        </form>
      )}
    </li>
  );
}

function Documents({ caseId, documents, setDocuments, canManage, onError }) {
  const [title, setTitle] = useState('');
  const [docType, setDocType] = useState('petition');
  const [access, setAccess] = useState('client_visible');
  const [file, setFile] = useState(null);
  const fileInput = useRef(null);

  async function upload(e) {
    e.preventDefault();
    const fd = new FormData();
    fd.append('case_id', caseId);
    fd.append('title', title);
    fd.append('doc_type', docType);
    fd.append('access_level', access);
    fd.append('file', file);
    try {
      const { data } = await api.post('/documents', fd);
      setDocuments((p) => upsert(p, data));
      setTitle(''); setFile(null);
      if (fileInput.current) fileInput.current.value = '';
    } catch (err) { onError(errorMessage(err)); }
  }

  // Downloads go through axios so the JWT is sent (a plain <a href> would not carry it)
  async function download(d) {
    try {
      const res = await api.get(`/documents/${d.id}/download`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = d.original_name || d.title;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) { onError('Download failed'); }
  }

  return (
    <div className="card">
      {canManage && (
        <form className="inline-form" onSubmit={upload}>
          <input placeholder="Document title" required value={title} onChange={(e) => setTitle(e.target.value)} />
          <select value={docType} onChange={(e) => setDocType(e.target.value)}>
            {['petition', 'affidavit', 'evidence', 'order', 'judgment', 'notice', 'other'].map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <select value={access} onChange={(e) => setAccess(e.target.value)}>
            <option value="client_visible">Visible to client</option>
            <option value="internal">Internal only</option>
          </select>
          <input ref={fileInput} type="file" required onChange={(e) => setFile(e.target.files[0])} />
          <button className="btn" type="submit">Upload</button>
        </form>
      )}
      <ul className="list">
        {documents.map((d) => (
          <li key={d.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <div>
              <b>{d.title}</b> <span className="tag">v{d.version}</span><span className="tag">{d.doc_type || 'document'}</span>
              {d.access_level === 'internal' && <span className="tag tag-internal">internal</span>}
              <div className="muted">{d.uploader ? `${d.uploader.name} · ` : ''}{fmt(d.created_at)}</div>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={() => download(d)}>Download</button>
          </li>
        ))}
        {documents.length === 0 && <li className="muted">No documents yet.</li>}
      </ul>
    </div>
  );
}

function Messages({ caseId, messages, setMessages, me, onError }) {
  const [text, setText] = useState('');
  const box = useRef(null);

  useEffect(() => { if (box.current) box.current.scrollTop = box.current.scrollHeight; }, [messages]);

  async function send(e) {
    e.preventDefault();
    if (!text.trim()) return;
    try {
      const { data } = await api.post('/messages', { case_id: caseId, body: text });
      setMessages((p) => (p.some((x) => x.id === data.id) ? p : [...p, data]));
      setText('');
    } catch (err) { onError(errorMessage(err)); }
  }

  return (
    <div className="card">
      <div className="chat" ref={box}>
        {messages.length === 0 && <div className="muted">No messages yet - start the conversation.</div>}
        {messages.map((m) => (
          <div key={m.id} className={`bubble ${m.sender && m.sender.id === me.id ? 'mine' : ''}`}>
            <div className="who">{m.sender ? m.sender.name : 'User'} · {m.sender && m.sender.role}</div>
            {m.body}
            <div className="when">{fmt(m.created_at)}</div>
          </div>
        ))}
      </div>
      <form className="inline-form" style={{ marginBottom: 0 }} onSubmit={send}>
        <input style={{ flex: 1 }} placeholder="Type a secure message..." value={text} onChange={(e) => setText(e.target.value)} />
        <button className="btn" type="submit">Send</button>
      </form>
    </div>
  );
}
