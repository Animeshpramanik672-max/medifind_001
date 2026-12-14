import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Bot, Hospital, AlertTriangle, Stethoscope, ArrowRight, Phone } from 'lucide-react';
import './AIChat.css';

const escapeHtml = (str) =>
  str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const AIMessage = ({
  content,
  isEmergency,
  recommendedSpecialty,
  recommendedDoctors = [],
  recommendedHospitals = [],
  onEmergencyClick,
}) => {
  const navigate = useNavigate();

  const formatBoldText = (text) => {
    const safe = escapeHtml(text);
    return safe.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  };

  const renderContent = (text) => {
    if (!text) return null;

    const paragraphs = text.split(/\n\n+/);

    return paragraphs.map((paragraph, index) => {
      const lines = paragraph.split('\n').map((l) => l.trim()).filter(Boolean);
      const isList = lines.length > 0 && lines.every((l) => l.startsWith('- ') || l.startsWith('* '));

      if (isList) {
        return (
          <ul key={index}>
            {lines.map((item, i) => (
              <li
                key={i}
                dangerouslySetInnerHTML={{ __html: formatBoldText(item.replace(/^[-*]\s+/, '')) }}
              />
            ))}
          </ul>
        );
      }

      // Mixed paragraph + bullets fallback
      if (lines.some((l) => l.startsWith('- ') || l.startsWith('* '))) {
        return (
          <div key={index}>
            {lines.map((line, i) =>
              line.startsWith('- ') || line.startsWith('* ') ? (
                <div
                  key={i}
                  style={{ paddingLeft: '10px', marginBottom: '4px' }}
                  dangerouslySetInnerHTML={{ __html: `• ${formatBoldText(line.replace(/^[-*]\s+/, ''))}` }}
                />
              ) : (
                <p key={i} dangerouslySetInnerHTML={{ __html: formatBoldText(line) }} />
              )
            )}
          </div>
        );
      }

      return (
        <p key={index} dangerouslySetInnerHTML={{ __html: formatBoldText(lines.join('<br/>')) }} />
      );
    });
  };

  return (
    <div className="ai-message-wrapper">
      <div className="ai-avatar">
        <Bot size={18} color="white" />
      </div>
      <div className="ai-message-content">
        {isEmergency && (
          <div className="ai-emergency-banner">
            <div className="ai-emergency-header">
              <AlertTriangle size={18} />
              <strong>Emergency Alert</strong>
            </div>
            <p>If you or someone else is experiencing severe symptoms, please seek emergency medical attention immediately.</p>
            <button className="ai-emergency-btn" onClick={onEmergencyClick}>
              <Hospital size={16} />
              Open Emergency SOS
            </button>
          </div>
        )}

        {recommendedSpecialty && (
          <div className="ai-rec-spec-pill">
            <Stethoscope size={13} /> Recommended Specialist: <strong>{recommendedSpecialty}</strong>
          </div>
        )}

        <div className="ai-text">
          {renderContent(content)}
        </div>

        {/* Recommended Doctors Cards */}
        {recommendedDoctors.length > 0 && (
          <div className="ai-rec-section">
            <div className="ai-rec-heading">
              <Stethoscope size={13} /> Recommended Doctors
            </div>
            <div className="ai-rec-list">
              {recommendedDoctors.map((doc) => (
                <button
                  key={doc._id}
                  type="button"
                  className="ai-rec-card"
                  onClick={() => navigate(`/doctors?search=${encodeURIComponent(doc.name || doc.specialization || '')}`)}
                >
                  <div className="ai-rec-card-main">
                    <strong>Dr. {doc.name}</strong>
                    <span>{doc.specialization}{doc.city ? ` · ${doc.city}` : ''}</span>
                  </div>
                  <div className="ai-rec-card-meta">
                    {doc.consultationFee ? <span className="ai-rec-fee">₹{doc.consultationFee}</span> : null}
                    <ArrowRight size={13} />
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Recommended Hospitals Cards */}
        {recommendedHospitals.length > 0 && (
          <div className="ai-rec-section">
            <div className="ai-rec-heading">
              <Hospital size={13} /> Recommended Hospitals
            </div>
            <div className="ai-rec-list">
              {recommendedHospitals.map((hosp) => (
                <div key={hosp._id} className="ai-rec-card-wrap">
                  <button
                    type="button"
                    className="ai-rec-card"
                    onClick={() => navigate(`/hospitals/${hosp._id}`)}
                  >
                    <div className="ai-rec-card-main">
                      <strong>{hosp.hospitalName}</strong>
                      <span>
                        {hosp.city || hosp.hospitalType}
                        {hosp.emergencyService ? ' · 24/7 Emergency' : ''}
                      </span>
                    </div>
                    <div className="ai-rec-card-meta">
                      {hosp.availableBeds > 0 && <span className="ai-rec-bed">{hosp.availableBeds} beds</span>}
                      <ArrowRight size={13} />
                    </div>
                  </button>
                  {hosp.phone && (
                    <a href={`tel:${hosp.phone}`} className="ai-rec-call" title="Call Hospital">
                      <Phone size={12} /> {hosp.phone}
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AIMessage;
