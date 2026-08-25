import React from 'react';
import { Bot } from 'lucide-react';
import './AIChat.css';

const TypingIndicator = () => {
  return (
    <div className="ai-message-wrapper">
      <div className="ai-avatar">
        <Bot size={18} color="white" />
      </div>
      <div className="ai-typing-content">
        <div className="typing-dots">
          <span></span>
          <span></span>
          <span></span>
        </div>
        <span className="typing-text">MediFind AI is thinking...</span>
      </div>
    </div>
  );
};

export default TypingIndicator;
