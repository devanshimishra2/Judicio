import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import StatusBadge, { STATUS_LABELS } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';

export default function Dashboard() {
  const { user } = useAuth();
  const [cases, setCases] = useState([]);
  const [hearings, setHearings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get('/cases'), api.get('/hearings/upcoming')])
      .then(([c, h]) => { setCases(c.data); setHearings(h.data); })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="page">Loading dashboard...</div>;

  const count = (s) => cases.filter((c) => c.status === s).length;
  const active = cases.filter((c) => !['disposed', 'closed'].includes(c.status)).length;

  return (
    <div className="page">
      <h2>Welcome back, {user.name.split(' ')[0]}</h2>
      <div className="muted">Here is what is happening across your {user.role === 'client' ? 'matters' : 'caseload'}.</div>

      <div className="stats">
        <div className="stat"><div className="num">{cases.length}</div><div className="lbl">Total cases</div></div>
        <div className="stat"><div className="num">{active}</div><div className="lbl">Active cases</div></div>
        <div className="stat"><div className="num">{hearings.length}</div><div className="lbl">Upcoming hearings</div></div>
        <div className="stat"><div className="num">{count('judgment_reserved')}</div><div className="lbl">{STATUS_LABELS.judgment_reserved}</div></div>
      </div>

      <h3>Upcoming hearings</h3>
      <div className="card table-wrap">
        {hearings.length === 0 ? <div className="muted">No upcoming hearings.</div> : (
          <table>
            <thead><tr><th>Date</th><th>Time</th><th>Case</th><th>Court room</th><th>Judge</th><th>Purpose</th></tr></thead>
            <tbody>
              {hearings.map((h) => (
                <tr key={h.id}>
                  <td><b>{h.hearing_date}</b></td>
                  <td>{h.hearing_time || '-'}</td>
                  <td><Link to={`/cases/${h.case_id}`}>{h.Case.case_number}</Link> <span className="muted">{h.Case.title}</span></td>
                  <td>{h.court_room || '-'}</td>
                  <td>{h.judge_name || '-'}</td>
                  <td>{h.purpose || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <h3>Recent cases</h3>
      <div className="card table-wrap">
        <table>
          <thead><tr><th>Case #</th><th>Title</th><th>Status</th><th>Lawyer</th><th>Client</th></tr></thead>
          <tbody>
            {cases.slice(0, 6).map((c) => (
              <tr key={c.id}>
                <td><Link to={`/cases/${c.id}`}>{c.case_number}</Link></td>
                <td>{c.title}</td>
                <td><StatusBadge status={c.status} /></td>
                <td>{c.leadLawyer.name}</td>
                <td>{c.client.name}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
