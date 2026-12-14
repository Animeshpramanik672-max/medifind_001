import React, { useState, useEffect, useRef } from 'react';
import { Bot, Minimize2, Trash2, Send, ShieldAlert } from 'lucide-react';
import { sendAiChatMessage } from '../../services/aiService';
import { useAuth } from '../../context/AuthContext';
import AIMessage from './AIMessage';
import UserMessage from './UserMessage';
import TypingIndicator from './TypingIndicator';
import './AIChat.css';

const SUGGESTED_QUESTIONS = [
  'Which doctor should I see for chest pain or high BP?',
  'Find top verified Cardiologists in MediFind',
  'Recommend a hospital with 24/7 emergency service',
  'Which specialist treats skin rash and allergy?',
  'Find a Pediatrician for my child',
];

const AIChatWindow = ({ isOpen, onClose, onNavigateToEmergency }) => {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [error, setError] = useState(null);
  const messagesEndRef = useRef(null);

  // Load history from localStorage on mount
  useEffect(() => {
    const savedHistory = localStorage.getItem('medifind_ai_chat_history');
    if (savedHistory) {
      try {
        setMessages(JSON.parse(savedHistory));
      } catch (e) {
        console.error("Failed to parse chat history");
        setMessages([]);
      }
    }
  }, []);

  // Save history to localStorage when messages change
  useEffect(() => {
    if (messages.length > 0) {
      localStorage.setItem('medifind_ai_chat_history', JSON.stringify(messages));
    } else {
      localStorage.removeItem('medifind_ai_chat_history');
    }
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const clearChat = () => {
    if (window.confirm("Are you sure you want to clear the chat history?")) {
      setMessages([]);
      setError(null);
    }
  };

  const handleSend = async (text = inputValue) => {
    const trimmedText = text.trim();
    if (!trimmedText) return;

    // Add user message to UI
    const userMsg = { role: 'user', content: trimmedText };
    const newMessages = [...messages, userMsg];
    
    setMessages(newMessages);
    setInputValue('');
    setIsTyping(true);
    setError(null);

    try {
      // Format history for backend (only last 10 messages to save tokens)
      const historyToSend = messages.slice(-10).map((m) => ({ role: m.role, content: m.content }));
      const coords = user?.location?.coordinates;
      const userLoc =
        Array.isArray(coords) && coords.length === 2 && (coords[0] !== 0 || coords[1] !== 0)
          ? { lng: coords[0], lat: coords[1] }
          : null;

      const response = await sendAiChatMessage(trimmedText, historyToSend, userLoc);

      const aiMsg = {
        role: 'assistant',
        content: response.answer,
        isEmergency: response.isEmergency,
        recommendedSpecialty: response.recommendedSpecialty || null,
        recommendedDoctors: response.recommendedDoctors || [],
        recommendedHospitals: response.recommendedHospitals || [],
      };

      setMessages((prev) => [...prev, aiMsg]);
    } catch (err) {
      setError(err.message || "Failed to connect to AI Assistant.");
    } finally {
      setIsTyping(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleSuggestionClick = (suggestion) => {
    handleSend(suggestion);
  };

  if (!isOpen) return null;

  return (
    <div className="ai-chat-window">
      {/* Header */}
      <div className="ai-chat-header">
        <div className="ai-chat-title-wrapper">
          <div className="ai-chat-bot-icon">
            <Bot size={20} color="white" />
          </div>
          <div>
            <h3>MediFind Care Finder AI</h3>
            <p>Doctors, Hospitals & Specialist Recommendations</p>
          </div>
        </div>
        <div className="ai-chat-actions">
          <button title="Clear Chat" onClick={clearChat}>
            <Trash2 size={18} />
          </button>
          <button title="Minimize" onClick={onClose}>
            <Minimize2 size={18} />
          </button>
        </div>
      </div>

      {/* Messages Area */}
      <div className="ai-chat-messages">
        {messages.length === 0 ? (
          <div className="ai-chat-welcome">
            <div className="welcome-card">
              <h4>Hello! 👋</h4>
              <p>I'm MediFind's <strong>Doctor & Hospital Recommendation Assistant</strong>.</p>
              <p>Ask me to find doctors, recommend the right specialist for your symptoms or health condition, or discover verified hospitals.</p>
              <div className="welcome-disclaimer">
                <ShieldAlert size={14} />
                <span>Scope: Doctor discovery, specialist recommendations, and hospital finder only.</span>
              </div>
              <p>What doctor or hospital are you looking for today?</p>
            </div>
            
            <div className="suggestion-chips">
              {SUGGESTED_QUESTIONS.map((q, idx) => (
                <button key={idx} className="suggestion-chip" onClick={() => handleSuggestionClick(q)}>
                  {q}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {messages.map((msg, index) => (
              msg.role === 'user' ? (
                <UserMessage key={index} content={msg.content} />
              ) : (
                <AIMessage
                  key={index}
                  content={msg.content}
                  isEmergency={msg.isEmergency}
                  recommendedSpecialty={msg.recommendedSpecialty}
                  recommendedDoctors={msg.recommendedDoctors}
                  recommendedHospitals={msg.recommendedHospitals}
                  onEmergencyClick={onNavigateToEmergency}
                />
              )
            ))}
            {isTyping && <TypingIndicator />}
            {error && (
              <div className="ai-chat-error">
                {error}
              </div>
            )}
          </>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="ai-chat-input-area">
        <textarea
          placeholder="Ask for a doctor, symptom specialist, or hospital..."
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          maxLength={1000}
          rows={1}
        />
        <button 
          className="send-button"
          disabled={!inputValue.trim() || isTyping}
          onClick={() => handleSend()}
        >
          <Send size={18} />
        </button>
      </div>
      <div className="ai-chat-footer">
        MediFind AI provides general info, not professional medical advice.
      </div>
    </div>
  );
};

export default AIChatWindow;
