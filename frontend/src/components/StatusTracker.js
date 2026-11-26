import React from 'react';
import { STATUS_LABELS } from './StatusBadge';

const STAGES = ['filed', 'in_progress', 'hearing_scheduled', 'judgment_reserved', 'disposed', 'closed'];

// Visual lifecycle tracker. "appealed" is shown as a branch state below the bar.
export default function StatusTracker({ status }) {
  const idx = STAGES.indexOf(status);
  const appealed = status === 'appealed';
  return (
    <div>
      <div className="tracker">
        {STAGES.map((s, i) => {
          const state = appealed ? (i <= STAGES.indexOf('disposed') ? 'done' : '') : i < idx ? 'done' : i === idx ? 'current' : '';
          return (
            <div key={s} className={`tracker-step ${state}`}>
              <div className="tracker-dot">{state === 'done' ? '✓' : i + 1}</div>
              <div className="tracker-label">{STATUS_LABELS[s]}</div>
            </div>
          );
        })}
      </div>
      {appealed && <div className="appeal-note">⚠ This case is under appeal</div>}
    </div>
  );
}
