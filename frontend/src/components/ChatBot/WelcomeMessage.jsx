import React from 'react';
import SuggestedTopics from './SuggestedTopics';

const WelcomeMessage = ({ onSuggestedTopicClick }) => {
  return (
    <div className="space-y-4">
      <div className="bg-white/[0.05] border border-white/10 rounded-2xl p-4 backdrop-blur-sm">
        <h3 className="text-base font-bold text-white mb-2">
          👋 Welcome to First Aid Assistant!
        </h3>
        <p className="text-sm text-gray-300 mb-3">
          I can help you with immediate guidance on:
        </p>
        <ul className="text-sm text-gray-400 space-y-1.5 mb-3">
          <li>🚗 Road accidents & emergency response</li>
          <li>🩸 Bleeding control & wound care</li>
          <li>💔 CPR & life-saving techniques</li>
          <li>🔥 Burns, fractures, and injuries</li>
          <li>😮‍💨 Poisoning, choking, and more</li>
        </ul>
        <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-3 mt-3">
          <p className="text-xs text-red-400 font-semibold">
            ⚠️ For life-threatening emergencies, call 112 immediately.
            This chatbot provides general guidance only.
          </p>
        </div>
      </div>

      <div>
        <p className="text-xs text-gray-500 mb-2 px-1">
          Try asking a question or select a topic:
        </p>
        <SuggestedTopics onTopicClick={onSuggestedTopicClick} />
      </div>
    </div>
  );
};

export default WelcomeMessage;
