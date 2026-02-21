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
    <form onSubmit={handleSubmit} className="border-t border-white/10 p-3" style={{ background: 'rgba(15,23,42,0.8)' }}>
      <div className="flex items-end gap-2">
        <div className="flex-1">
          <textarea
            ref={textareaRef}
            value={value}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            disabled={disabled}
            className="w-full px-3 py-2.5 bg-white/[0.06] border border-white/10 rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-teal-500/50 focus:border-teal-500/30 text-sm text-gray-200 placeholder-gray-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            rows={1}
            style={{ maxHeight: '120px' }}
            aria-label="Type your first aid question"
          />
          <div className="flex justify-between items-center mt-1 px-1">
            <p className="text-xs text-gray-600">
              Enter to send, Shift+Enter new line
            </p>
            <p className={`text-xs ${isOverLimit ? 'text-red-400 font-semibold' : 'text-gray-600'}`}>
              {charCount}/{maxLength}
            </p>
          </div>
        </div>
        <button
          type="submit"
          disabled={disabled || !value.trim() || isOverLimit}
          className="bg-gradient-to-br from-teal-600 to-teal-700 hover:from-teal-500 hover:to-teal-600 text-white rounded-xl px-4 py-2.5 transition-all disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center shadow-lg shadow-teal-600/20"
          style={{ minHeight: '40px', minWidth: '50px' }}
          aria-label="Send message"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
          </svg>
        </button>
      </div>
    </form>
  );
};

export default ChatInput;
