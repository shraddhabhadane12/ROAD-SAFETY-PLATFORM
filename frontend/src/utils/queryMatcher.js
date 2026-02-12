// Query matching utility for First Aid Chatbot
// Matches user queries to FAQ entries using keyword-based search

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'how', 'what', 'when', 'where', 'why', 'who',
  'do', 'does', 'is', 'are', 'was', 'were', 'to', 'for', 'of', 'in',
  'on', 'at', 'i', 'you', 'should', 'can', 'could', 'would', 'will',
  'my', 'me', 'we', 'us', 'they', 'them', 'it', 'this', 'that'
]);

/**
 * Preprocesses a query string by removing punctuation, stop words, and tokenizing
 * @param {string} query - The user's query
 * @returns {string[]} - Array of significant tokens
 */
export function preprocessQuery(query) {
  if (!query || typeof query !== 'string') return [];
  
  return query
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ') // Remove punctuation
    .split(/\s+/)
    .filter(word => word.length > 2 && !STOP_WORDS.has(word));
}

/**
 * Calculates relevance score for an FAQ entry against query tokens
 * @param {string[]} queryTokens - Preprocessed query tokens
 * @param {object} faq - FAQ entry object
 * @returns {number} - Relevance score
 */
export function calculateScore(queryTokens, faq) {
  let score = 0;
  
  // Exact question match (very high score)
  const questionTokens = preprocessQuery(faq.question);
  const exactMatch = queryTokens.every(token => 
    questionTokens.some(qt => qt.includes(token) || token.includes(qt))
  );
  if (exactMatch) score += 100;
  
  // Keyword matches (high score)
  const keywordMatches = queryTokens.filter(token =>
    faq.keywords.some(keyword => 
      keyword.toLowerCase().includes(token) || token.includes(keyword.toLowerCase())
    )
  ).length;
  score += keywordMatches * 10;
  
  // Tag matches (medium score)
  const tagMatches = queryTokens.filter(token =>
    faq.tags.some(tag => 
      tag.toLowerCase().includes(token) || token.includes(tag.toLowerCase())
    )
  ).length;
  score += tagMatches * 5;
  
  // Answer text matches (low score)
  const answerTokens = preprocessQuery(faq.answer);
  const answerMatches = queryTokens.filter(token =>
    answerTokens.some(at => at.includes(token) || token.includes(at))
  ).length;
  score += answerMatches * 2;
  
  // Priority bonus
  score += faq.priority;
  
  return score;
}

/**
 * Matches a user query against the FAQ database
 * @param {string} query - User's question
 * @param {object} faqDatabase - The FAQ database object
 * @returns {object} - Match results with type and FAQs
 */
export function matchQuery(query, faqDatabase) {
  if (!query || !faqDatabase || !faqDatabase.faqs) {
    return {
      type: 'error',
      message: 'Invalid query or database'
    };
  }
  
  const tokens = preprocessQuery(query);
  
  if (tokens.length === 0) {
    return {
      type: 'no-results',
      message: 'Please enter a question about first aid.',
      suggestions: getPopularFAQs(faqDatabase, 3)
    };
  }
  
  // Calculate scores for all FAQs
  const scores = faqDatabase.faqs.map(faq => ({
    faq,
    score: calculateScore(tokens, faq)
  }));
  
  // Sort by score descending
  scores.sort((a, b) => b.score - a.score);
  
  // If top score is too low, return no results
  if (scores[0].score < 10) {
    return {
      type: 'no-results',
      message: 'I couldn\'t find information on that topic. Try these popular questions:',
      suggestions: getPopularFAQs(faqDatabase, 3)
    };
  }
  
  // Return top 3 results
  return {
    type: 'results',
    faqs: scores.slice(0, 3).map(s => s.faq)
  };
}

/**
 * Gets the most popular FAQs based on priority
 * @param {object} faqDatabase - The FAQ database
 * @param {number} count - Number of FAQs to return
 * @returns {object[]} - Array of FAQ objects
 */
export function getPopularFAQs(faqDatabase, count = 5) {
  if (!faqDatabase || !faqDatabase.faqs) return [];
  
  return [...faqDatabase.faqs]
    .sort((a, b) => b.priority - a.priority)
    .slice(0, count);
}

/**
 * Gets category information for an FAQ
 * @param {object} faq - FAQ entry
 * @param {object} faqDatabase - The FAQ database
 * @returns {object|null} - Category object or null
 */
export function getCategoryForFAQ(faq, faqDatabase) {
  if (!faq || !faqDatabase || !faqDatabase.categories) return null;
  
  return faqDatabase.categories.find(cat => cat.id === faq.categoryId) || null;
}

/**
 * Sanitizes user input to prevent XSS
 * @param {string} input - User input string
 * @returns {string} - Sanitized string
 */
export function sanitizeInput(input) {
  if (!input || typeof input !== 'string') return '';
  
  // Remove HTML tags
  const withoutTags = input.replace(/<[^>]*>/g, '');
  
  // Escape special characters
  return withoutTags
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;');
}
