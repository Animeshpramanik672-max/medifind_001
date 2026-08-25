import React from 'react';
import './AIChat.css';

const UserMessage = ({ content }) => {
  return (
    <div className="user-message-wrapper">
      <div className="user-message-content">
        {content}
      </div>
    </div>
  );
};

export default UserMessage;
