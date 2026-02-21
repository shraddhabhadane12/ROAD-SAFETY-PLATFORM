import React, { useEffect, useRef } from 'react';
import Message from './Message';
import WelcomeMessage from './WelcomeMessage';
import TypingIndicator from './TypingIndicator';

const MessageList = ({ messages, isTyping, onSuggestedTopicClick, faqDatabase }) => {
  const messagesEndRef = useRef(null);
  const containerRef = useRef(null);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    if (messagesEndRef.current && containerRef.current) {
      const container = containerRef.current;
      const isScrolledToBottom =
        container.scrollHeight - container.scrollTop <= container.clientHeight + 100;

      // Only auto-scroll if user is near the bottom
      if (isScrolledToBottom || messages.length === 0) {
        messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
      }
    }
  }, [messages, isTyping]);

  return (
    <div
      ref={containerRef}
      className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar"
      style={{ background: 'rgba(15,23,42,0.6)' }}
      role="log"
      aria-live="polite"
      aria-atomic="false"
    >
      {messages.length === 0 ? (
        <WelcomeMessage onSuggestedTopicClick={onSuggestedTopicClick} />
      ) : (
        messages.map((message) => (
          <Message
            key={message.id}
            message={message}
            faqDatabase={faqDatabase}
          />
        ))
      )}

      {isTyping && <TypingIndicator />}

      <div ref={messagesEndRef} />
    </div>
  );
};

export default MessageList;
