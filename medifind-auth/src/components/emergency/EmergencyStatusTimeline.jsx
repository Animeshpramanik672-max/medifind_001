import React from 'react';
import { CheckCircle2, Circle, Clock, XCircle } from 'lucide-react';
import { SOS_TIMELINE_STEPS } from '../../services/sosService';

export default function EmergencyStatusTimeline({ status, statusHistory = [] }) {
  const historyMap = new Map();
  statusHistory.forEach((entry) => {
    historyMap.set(entry.status, entry);
  });

  const currentIdx = SOS_TIMELINE_STEPS.findIndex((s) => s.key === status);
  const isCancelled = status === 'cancelled';

  const formatTime = (dateStr) => {
    if (!dateStr) return null;
    try {
      return new Date(dateStr).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
    } catch {
      return null;
    }
  };

  return (
    <div className="sos-timeline-card">
      <div className="sos-timeline-head">
        <h3>Live Response Timeline</h3>
        <span className="sos-timeline-note">Updated only from verified backend events</span>
      </div>

      {isCancelled && (
        <div className="sos-cancelled-alert">
          <XCircle size={18} />
          <div>
            <strong>Emergency Request Cancelled</strong>
            <p>
              {historyMap.get('cancelled')?.note || 'This SOS request has been marked cancelled.'}
            </p>
          </div>
        </div>
      )}

      <ol className="sos-timeline-list">
        {SOS_TIMELINE_STEPS.map((step, index) => {
          const entry = historyMap.get(step.key);
          const isCompleted = Boolean(entry) || (!isCancelled && currentIdx >= index);
          const isCurrent = !isCancelled && status === step.key;

          return (
            <li
              key={step.key}
              className={`sos-timeline-item ${isCompleted ? 'is-done' : ''} ${
                isCurrent ? 'is-current' : ''
              }`}
            >
              <div className="sos-timeline-marker">
                {isCompleted ? (
                  <CheckCircle2 size={18} />
                ) : isCurrent ? (
                  <Clock size={18} />
                ) : (
                  <Circle size={16} />
                )}
              </div>

              <div className="sos-timeline-content">
                <div className="sos-timeline-row">
                  <strong>{step.label}</strong>
                  {entry?.timestamp && (
                    <span className="sos-timeline-time">{formatTime(entry.timestamp)}</span>
                  )}
                </div>
                <p>{entry?.note || step.detail}</p>
                {entry?.updatedByName && (
                  <small className="sos-timeline-actor">
                    Confirmed by {entry.updatedByName} ({entry.updatedByRole})
                  </small>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
