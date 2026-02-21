import React from 'react';
import { getCategoryForFAQ } from '../../utils/queryMatcher';

const Message = ({ message, faqDatabase }) => {
  const { type, content, faq, categoryId, suggestions } = message;

  // Get category info if available
  const category = faq && faqDatabase
    ? getCategoryForFAQ(faq, faqDatabase)
    : null;

  if (type === 'user') {
    return (
      <div className="flex justify-end">
        <div className="bg-gradient-to-br from-teal-600 to-teal-700 text-white rounded-2xl rounded-br-md px-4 py-2.5 max-w-[80%] break-words shadow-lg shadow-teal-600/20">
          <p className="text-sm">{content}</p>
        </div>
      </div>
    );
  }

  if (type === 'bot') {
    return (
      <div className="flex justify-start">
        <div className="bg-white/[0.07] border border-white/10 rounded-2xl rounded-bl-md px-4 py-3 max-w-[85%] backdrop-blur-sm">
          {category && (
            <div className="flex items-center gap-2 mb-2 pb-2 border-b border-white/10">
              <span className="text-lg">{category.icon}</span>
              <span className="text-xs font-semibold text-gray-400">
                {category.name}
              </span>
            </div>
          )}
          {faq && (
            <p className="text-xs font-semibold text-gray-300 mb-2">
              {faq.question}
            </p>
          )}
          <p className="text-sm text-gray-200 whitespace-pre-line leading-relaxed">{content}</p>

          {suggestions && suggestions.length > 0 && (
            <div className="mt-3 pt-3 border-t border-white/10">
              <p className="text-xs text-gray-500 mb-2">Related questions:</p>
              <div className="space-y-1">
                {suggestions.slice(0, 3).map((suggestion) => (
                  <p key={suggestion.id} className="text-xs text-cyan-400">
                    • {suggestion.question}
                  </p>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (type === 'system') {
    return (
      <div className="flex justify-center">
        <div className="bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-xl px-4 py-2 max-w-[90%] text-center">
          <p className="text-xs">{content}</p>
        </div>
      </div>
    );
  }

  return null;
};

export default Message;
