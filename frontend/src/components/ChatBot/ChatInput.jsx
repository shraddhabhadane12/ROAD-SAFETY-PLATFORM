import React, { useState, useRef } from 'react';

const ChatInput = ({ onSend, disabled, placeholder = 'Ask a first aid question...' }) => {
  const [value, setValue] = useState('');
  const textareaRef = useRef(null);
  const maxLength = 500;

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = value.trim();
    
    if (!trimmed || disabled) return;
    
    if (trimmed.length > maxLength) {
      return;
    }
    
    onSend(trimmed);
    setValue('');
    
    // Reset textarea height
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const handleChange = (e) => {
    setValue(e.target.value);
    
    // Auto-resize textarea
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 120) + 'px';
    }
  };

  const charCount = value.length;
  const isOverLimit = charCount > maxLength;

  return (
    <form onSubmit={handleSubmit} className="border-t border-gray-200 p-3 bg-white rounded-b-xl">
      <div className="flex items-end gap-2">
        <div className="flex-1">
          <textarea
            ref={textareaRef}
            value={value}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            disabled={disabled}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm disabled:bg-gray-100 disabled:cursor-not-allowed"
            rows={1}
            style={{ maxHeight: '120px' }}
            aria-label="Type your first aid question"
          />
          <div className="flex justify-between items-center mt-1 px-1">
            <p className="text-xs text-gray-500">
              Press Enter to send, Shift+Enter for new line
            </p>
            <p className={`text-xs ${isOverLimit ? 'text-red-600 font-semibold' : 'text-gray-400'}`}>
              {charCount}/{maxLength}
            </p>
          </div>
        </div>
        <button
          type="submit"
          disabled={disabled || !value.trim() || isOverLimit}
          className="bg-red-600 hover:bg-red-700 text-white rounded-lg px-4 py-2 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center justify-center"
          style={{ minHeight: '40px', minWidth: '60px' }}
          aria-label="Send message"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-5 w-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
            />
          </svg>
        </button>
      </div>
    </form>
  );
};

export default ChatInput;
