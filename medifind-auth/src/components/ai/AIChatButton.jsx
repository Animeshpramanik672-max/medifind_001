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
        <>
          <Bot size={28} color="white" />
          {unreadCount > 0 && (
            <span className="ai-chat-badge">{unreadCount}</span>
          )}
        </>
      )}
    </button>
  );
};

export default AIChatButton;
