import React from 'react';
import { Info, Check, Clock, FileSpreadsheet, CreditCard, PhoneForwarded } from 'lucide-react';

const WhatToExpect = () => {
  const expectations = [
    {
      id: 1,
      icon: <Clock size={13} />,
      title: 'Arrive 10 Mins Early',
      desc: 'Allows time for quick clinic check-in and vital signs screening.',
    },
    {
      id: 2,
      icon: <FileSpreadsheet size={13} />,
      title: 'Previous Medical Reports',
      desc: 'Bring recent lab results, diagnostic scans, and current prescriptions.',
    },
    {
      id: 3,
      icon: <CreditCard size={13} />,
      title: 'Carry Valid Identification',
      desc: 'Keep photo ID or health insurance card ready for verification.',
    },
    {
      id: 4,
      icon: <PhoneForwarded size={13} />,
      title: 'Notify if Delayed',
      desc: 'Call the clinic helpline if you run into traffic or unexpected delays.',
    },
  ];

  return (
    <div className="what-to-expect-card">
      <div className="what-to-expect-header">
        <Info size={18} color="#4285F4" />
        <span>Before Your Appointment — Important Guidelines</span>
      </div>

      <div className="what-to-expect-grid">
        {expectations.map((item) => (
          <div key={item.id} className="expect-item">
            <div className="expect-icon-dot">
              <Check size={12} />
            </div>
            <div>
              <strong style={{ display: 'block', fontSize: '0.85rem', color: 'var(--user-text-primary, #0f172a)' }}>
                {item.title}
              </strong>
              <p style={{ margin: '3px 0 0', fontSize: '0.78rem', color: 'var(--user-text-muted, #64748b)' }}>
                {item.desc}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default WhatToExpect;
