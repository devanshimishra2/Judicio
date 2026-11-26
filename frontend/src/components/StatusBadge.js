import React from 'react';

export const STATUS_LABELS = {
  filed: 'Filed',
  in_progress: 'In Progress',
  hearing_scheduled: 'Hearing Scheduled',
  judgment_reserved: 'Judgment Reserved',
  disposed: 'Disposed',
  appealed: 'Appealed',
  closed: 'Closed'
};

export default function StatusBadge({ status }) {
  return <span className={`badge badge-${status}`}>{STATUS_LABELS[status] || status}</span>;
}
