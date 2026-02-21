import React, { useRef, useEffect } from 'react';
import ChatHeader from './ChatHeader';
import MessageList from './MessageList';
import ChatInput from './ChatInput';

const ChatInterface = ({
  isOpen,
  messages,
  isTyping,
  onClose,
  onSendMessage,
  onSuggestedTopicClick,
  faqDatabase
}) => {
  const modalRef = useRef(null);

  // Focus trap
  useEffect(() => {
    if (!isOpen) return;

    const modal = modalRef.current;
    if (!modal) return;

    const focusableElements = modal.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];

    function handleTab(e) {
      if (e.key !== 'Tab') return;

      if (e.shiftKey) {
        if (document.activeElement === firstElement) {
          lastElement?.focus();
          e.preventDefault();
        }
      } else {
        if (document.activeElement === lastElement) {
          firstElement?.focus();
          e.preventDefault();
        }
      }
    }

    modal.addEventListener('keydown', handleTab);
    firstElement?.focus();

    return () => modal.removeEventListener('keydown', handleTab);
  }, [isOpen]);

  // Escape to close
  useEffect(() => {
    function handleEscape(e) {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    }

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);

  return (
    <div
      ref={modalRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="chatbot-title"
      className="fixed bottom-20 right-5 w-[380px] max-w-[calc(100vw-2.5rem)] h-[600px] max-h-[80vh] rounded-2xl shadow-2xl flex flex-col z-40 md:bottom-24 md:right-5 overflow-hidden border border-white/10"
      style={{
        animation: 'slideUp 0.3s ease-out',
        background: 'linear-gradient(145deg, rgba(15,23,42,0.98), rgba(30,41,59,0.98))',
        backdropFilter: 'blur(20px)'
      }}
    >
      <style>{`
        @keyframes slideUp {
          from {
            transform: translateY(20px);
            opacity: 0;
          }
          to {
            transform: translateY(0);
            opacity: 1;
          }
        }
        
        @media (max-width: 640px) {
          .chat-interface-mobile {
            width: 100vw;
            height: 80vh;
            bottom: 0;
            right: 0;
            border-radius: 12px 12px 0 0;
          }
        }
      `}</style>

      <ChatHeader onClose={onClose} />

      <MessageList
        messages={messages}
        isTyping={isTyping}
        onSuggestedTopicClick={onSuggestedTopicClick}
        faqDatabase={faqDatabase}
      />

      <ChatInput onSend={onSendMessage} disabled={isTyping} />
    </div>
  );
};

export default ChatInterface;
