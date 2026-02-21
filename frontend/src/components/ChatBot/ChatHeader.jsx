import React from 'react';

const ChatHeader = ({ onClose }) => {
  return (
    <div className="bg-gradient-to-r from-teal-600 to-teal-700 text-white p-4 rounded-t-2xl flex items-center justify-between shadow-lg">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 bg-white/15 rounded-xl flex items-center justify-center">
          <span className="text-lg">🚑</span>
        </div>
        <div>
          <h2 id="chatbot-title" className="text-base font-bold">
            First Aid Assistant
          </h2>
          <p className="text-xs text-teal-200">
            Emergency guidance & road safety
          </p>
        </div>
      </div>
      <button
        onClick={onClose}
        className="text-white/80 hover:text-white hover:bg-white/10 rounded-xl p-2 transition-all"
        aria-label="Close chatbot"
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
};

export default ChatHeader;
