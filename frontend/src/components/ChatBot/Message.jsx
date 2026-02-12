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
        <div className="bg-blue-600 text-white rounded-lg px-4 py-2 max-w-[80%] break-words">
          <p className="text-sm">{content}</p>
        </div>
      </div>
    );
  }

  if (type === 'bot') {
    return (
      <div className="flex justify-start">
        <div className="bg-white border border-gray-200 rounded-lg px-4 py-3 max-w-[85%] shadow-sm">
          {category && (
            <div className="flex items-center gap-2 mb-2 pb-2 border-b border-gray-100">
              <span className="text-lg">{category.icon}</span>
              <span className="text-xs font-semibold text-gray-600">
                {category.name}
              </span>
            </div>
          )}
          {faq && (
            <p className="text-xs font-semibold text-gray-700 mb-2">
              {faq.question}
            </p>
          )}
          <p className="text-sm text-gray-800 whitespace-pre-line">{content}</p>
          
          {suggestions && suggestions.length > 0 && (
            <div className="mt-3 pt-3 border-t border-gray-100">
              <p className="text-xs text-gray-500 mb-2">Related questions:</p>
              <div className="space-y-1">
                {suggestions.slice(0, 3).map((suggestion) => (
                  <p key={suggestion.id} className="text-xs text-blue-600">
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
        <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 rounded-lg px-4 py-2 max-w-[90%] text-center">
          <p className="text-xs">{content}</p>
        </div>
      </div>
    );
  }

  return null;
};

export default Message;
