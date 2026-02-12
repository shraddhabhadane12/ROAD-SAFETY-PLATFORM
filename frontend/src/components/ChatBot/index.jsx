import React, { useState, useEffect } from 'react';
import FloatingIcon from './FloatingIcon';
import ChatInterface from './ChatInterface';
import faqDatabase from '../../data/faqDatabase.json';
import { matchQuery, sanitizeInput } from '../../utils/queryMatcher';

const ChatBot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [isTyping, setIsTyping] = useState(false);

  // Load conversation history from sessionStorage on mount
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem('chatbot-history');
      if (saved) {
        setMessages(JSON.parse(saved));
      }
    } catch (e) {
      console.warn('Unable to load chat history:', e);
    }
  }, []);

  // Save conversation history to sessionStorage
  useEffect(() => {
    if (messages.length > 0) {
      try {
        sessionStorage.setItem('chatbot-history', JSON.stringify(messages));
      } catch (e) {
        console.warn('Unable to save chat history:', e);
      }
    }
  }, [messages]);

  const toggleChat = () => {
    setIsOpen(!isOpen);
  };

  const addMessage = (message) => {
    setMessages(prev => [...prev, {
      ...message,
      id: `msg-${Date.now()}-${Math.random()}`,
      timestamp: Date.now()
    }]);
  };

  const handleUserQuery = (query) => {
    // Sanitize and validate input
    const sanitized = sanitizeInput(query.trim());
    
    if (!sanitized || sanitized.length === 0) {
      return;
    }

    if (sanitized.length > 500) {
      addMessage({
        type: 'system',
        content: 'Please keep your question under 500 characters.'
      });
      return;
    }

    // Add user message
    addMessage({
      type: 'user',
      content: sanitized
    });

    // Show typing indicator
    setIsTyping(true);

    // Simulate processing delay for better UX
    setTimeout(() => {
      try {
        const result = matchQuery(sanitized, faqDatabase);
        
        if (result.type === 'results') {
          // Add bot response with FAQs
          result.faqs.forEach((faq, index) => {
            setTimeout(() => {
              addMessage({
                type: 'bot',
                content: faq.answer,
                faq: faq,
                categoryId: faq.categoryId
              });
            }, index * 300);
          });
        } else if (result.type === 'no-results') {
          addMessage({
            type: 'bot',
            content: result.message,
            suggestions: result.suggestions
          });
        } else {
          addMessage({
            type: 'system',
            content: 'Something went wrong. Please try rephrasing your question.'
          });
        }
      } catch (error) {
        console.error('Query matching error:', error);
        addMessage({
          type: 'system',
          content: '⚠️ Unable to process your question. For emergencies, call 112 immediately.'
        });
      }
      
      setIsTyping(false);
    }, 500);
  };

  const handleSuggestedTopicClick = (topic) => {
    handleUserQuery(topic);
  };

  return (
    <>
      <FloatingIcon 
        isOpen={isOpen} 
        onClick={toggleChat}
      />
      {isOpen && (
        <ChatInterface
          isOpen={isOpen}
          messages={messages}
          isTyping={isTyping}
          onClose={toggleChat}
          onSendMessage={handleUserQuery}
          onSuggestedTopicClick={handleSuggestedTopicClick}
          faqDatabase={faqDatabase}
        />
      )}
    </>
  );
};

export default ChatBot;
