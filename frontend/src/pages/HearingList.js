import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';

export default function HearingList() {
  const [hearings, setHearings] = useState(null);

  useEffect(() => { api.get('/hearings/upcoming').then((r) => setHearings(r.data)); }, []);

  return (
    <div className="page">
      <h2>Upcoming hearings</h2>
      <div className="muted">Sorted by date. Reminders can be wired to email / SMS in a later phase.</div>
      <div className="card table-wrap" style={{ marginTop: 16 }}>
        {hearings === null ? 'Loading...' : hearings.length === 0 ? <div className="muted">No upcoming hearings.</div> : (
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
    </div>
  );
}
