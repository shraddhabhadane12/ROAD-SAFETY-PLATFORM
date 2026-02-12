import React from 'react';

const SUGGESTED_TOPICS = [
  { id: 1, text: 'What to do at a road accident?', icon: '🚗' },
  { id: 2, text: 'How to stop severe bleeding?', icon: '🩸' },
  { id: 3, text: 'How to perform CPR?', icon: '💔' },
  { id: 4, text: 'What to do for burns?', icon: '🔥' },
  { id: 5, text: 'How to help a choking person?', icon: '😮‍💨' }
];

const SuggestedTopics = ({ onTopicClick }) => {
  return (
    <div className="flex flex-wrap gap-2">
      {SUGGESTED_TOPICS.map((topic) => (
        <button
          key={topic.id}
          onClick={() => onTopicClick(topic.text)}
          className="bg-white hover:bg-blue-50 border border-gray-300 hover:border-blue-400 text-gray-700 hover:text-blue-700 rounded-full px-3 py-2 text-xs font-medium transition-colors flex items-center gap-1 shadow-sm"
        >
          <span>{topic.icon}</span>
          <span>{topic.text}</span>
        </button>
      ))}
    </div>
  );
};

export default SuggestedTopics;
