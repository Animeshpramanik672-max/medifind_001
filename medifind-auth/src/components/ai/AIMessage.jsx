import React from 'react';
import { Bot, Hospital, AlertTriangle } from 'lucide-react';
import './AIChat.css';

const AIMessage = ({ content, isEmergency, onEmergencyClick }) => {
  // Simple markdown-to-html rendering for lists and bold text
  const renderContent = (text) => {
    if (!text) return null;
    
    // Split by double newlines for paragraphs
    const paragraphs = text.split('\\n\\n');
    
    return paragraphs.map((paragraph, index) => {
      // Check if it's a list
      if (paragraph.includes('\\n- ') || paragraph.startsWith('- ')) {
        const items = paragraph.split('\\n').map(item => item.replace(/^- /, '').trim()).filter(Boolean);
        return (
          <ul key={index}>
            {items.map((item, i) => (
              <li key={i} dangerouslySetInnerHTML={{ __html: formatBoldText(item) }} />
            ))}
          </ul>
        );
      }
      
      // Standard paragraph
      return (
        <p key={index} dangerouslySetInnerHTML={{ __html: formatBoldText(paragraph.replace(/\\n/g, '<br/>')) }} />
      );
    });
  };

  const formatBoldText = (text) => {
    return text.replace(/\\*\\*(.*?)\\*\\*/g, '<strong>$1</strong>');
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
              Find Emergency Hospital
            </button>
          </div>
        )}
        
        <div className="ai-text">
          {renderContent(content)}
        </div>
      </div>
    </div>
  );
};

export default AIMessage;
