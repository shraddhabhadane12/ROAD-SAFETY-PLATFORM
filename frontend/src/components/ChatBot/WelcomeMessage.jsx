import React from 'react';
import SuggestedTopics from './SuggestedTopics';

const WelcomeMessage = ({ onSuggestedTopicClick }) => {
  return (
    <div className="space-y-4">
      <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">
        <h3 className="text-lg font-semibold text-gray-800 mb-2">
          👋 Welcome to First Aid Assistant!
        </h3>
        <p className="text-sm text-gray-700 mb-3">
          I can help you with immediate guidance on:
        </p>
        <ul className="text-sm text-gray-700 space-y-1 mb-3">
          <li>• Road accidents & emergency response</li>
          <li>• Bleeding control & wound care</li>
          <li>• CPR & life-saving techniques</li>
          <li>• Burns, fractures, and injuries</li>
          <li>• Poisoning, choking, and more</li>
        </ul>
        <div className="bg-red-50 border border-red-200 rounded p-3 mt-3">
          <p className="text-xs text-red-800 font-semibold">
            ⚠️ IMPORTANT: For life-threatening emergencies, call 112 immediately. 
            This chatbot provides general guidance only and is not a substitute for professional medical care.
          </p>
        </div>
      </div>

      <div>
        <p className="text-xs text-gray-600 mb-2 px-1">
          Try asking a question or select a topic below:
        </p>
        <SuggestedTopics onTopicClick={onSuggestedTopicClick} />
      </div>
    </div>
  );
};

export default WelcomeMessage;
