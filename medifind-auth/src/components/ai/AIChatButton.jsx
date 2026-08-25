import React from 'react';
import { Bot, X } from 'lucide-react';
import './AIChat.css';

const AIChatButton = ({ isOpen, toggleChat, unreadCount }) => {
  return (
    <button 
      className={`ai-chat-button ${isOpen ? 'open' : ''}`}
      onClick={toggleChat}
      aria-label="Toggle AI Health Assistant"
    >
      {isOpen ? (
        <X size={28} color="white" />
      ) : (
        <div className="ai-chat-button-content">
          <Bot size={24} color="white" />
          <span className="ai-chat-text">Ask AI ✨</span>
          {unreadCount > 0 && (
            <span className="ai-chat-badge">{unreadCount}</span>
          )}
        </div>
      )}
    </button>
  );
};

export default AIChatButton;
