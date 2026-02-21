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
          className="bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 hover:border-white/20 text-gray-300 hover:text-white rounded-xl px-3 py-2 text-xs font-medium transition-all flex items-center gap-1.5"
        >
          <span>{topic.icon}</span>
          <span>{topic.text}</span>
        </button>
      ))}
    </div>
  );
};

export default SuggestedTopics;
