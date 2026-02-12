import { describe, it, expect } from 'vitest';
import { 
  preprocessQuery, 
  calculateScore, 
  matchQuery, 
  getPopularFAQs,
  getCategoryForFAQ,
  sanitizeInput 
} from './queryMatcher';

describe('Query Matcher Utility', () => {
  const mockFAQDatabase = {
    categories: [
      { id: 'bleeding-control', name: 'Bleeding Control', icon: '🩸', priority: 9, color: '#B91C1C' },
      { id: 'cpr-basics', name: 'CPR Basics', icon: '💔', priority: 10, color: '#7F1D1D' }
    ],
    faqs: [
      {
        id: 'faq-001',
        categoryId: 'bleeding-control',
        question: 'What is the first step for heavy bleeding?',
        answer: 'Apply firm direct pressure to the wound immediately.',
        keywords: ['heavy bleeding', 'pressure', 'wound', 'stop bleeding'],
        tags: ['bleeding-control', 'serious'],
        priority: 10,
        relatedFaqIds: []
      },
      {
        id: 'faq-002',
        categoryId: 'cpr-basics',
        question: 'What does CPR stand for?',
        answer: 'Cardiopulmonary resuscitation',
        keywords: ['cpr', 'cardiopulmonary resuscitation', 'life-saving'],
        tags: ['cpr', 'definition'],
        priority: 7,
        relatedFaqIds: []
      },
      {
        id: 'faq-003',
        categoryId: 'cpr-basics',
        question: 'When is CPR needed?',
        answer: 'When there is no breathing and no pulse.',
        keywords: ['cpr needed', 'no breathing', 'no pulse', 'emergency'],
        tags: ['cpr', 'serious', 'life-threatening'],
        priority: 10,
        relatedFaqIds: []
      }
    ]
  };

  describe('preprocessQuery', () => {
    it('should convert to lowercase and remove punctuation', () => {
      const result = preprocessQuery('What is CPR?');
      expect(result).toEqual(['cpr']);
    });

    it('should remove stop words', () => {
      const result = preprocessQuery('How do I stop the bleeding?');
      expect(result).toEqual(['stop', 'bleeding']);
    });

    it('should filter out short words', () => {
      const result = preprocessQuery('I am ok');
      expect(result).toEqual([]);
    });

    it('should handle empty input', () => {
      expect(preprocessQuery('')).toEqual([]);
      expect(preprocessQuery(null)).toEqual([]);
      expect(preprocessQuery(undefined)).toEqual([]);
    });

    it('should handle special characters', () => {
      const result = preprocessQuery('CPR!!! Help???');
      expect(result).toEqual(['cpr', 'help']);
    });
  });

  describe('calculateScore', () => {
    it('should give high score for exact keyword match', () => {
      const tokens = ['bleeding', 'heavy'];
      const score = calculateScore(tokens, mockFAQDatabase.faqs[0]);
      expect(score).toBeGreaterThan(10);
    });

    it('should give score for tag matches', () => {
      const tokens = ['cpr'];
      const score = calculateScore(tokens, mockFAQDatabase.faqs[1]);
      expect(score).toBeGreaterThan(0);
    });

    it('should include priority bonus', () => {
      const tokens = ['test'];
      const score = calculateScore(tokens, mockFAQDatabase.faqs[0]);
      expect(score).toBeGreaterThanOrEqual(mockFAQDatabase.faqs[0].priority);
    });

    it('should return higher score for better matches', () => {
      const tokens = ['cpr'];
      const score1 = calculateScore(tokens, mockFAQDatabase.faqs[1]);
      const score2 = calculateScore(tokens, mockFAQDatabase.faqs[0]);
      expect(score1).toBeGreaterThan(score2);
    });
  });

  describe('matchQuery', () => {
    it('should return results for valid query', () => {
      const result = matchQuery('heavy bleeding', mockFAQDatabase);
      expect(result.type).toBe('results');
      expect(result.faqs).toBeDefined();
      expect(result.faqs.length).toBeGreaterThan(0);
    });

    it('should return no-results for unmatched query', () => {
      const result = matchQuery('xyz abc def', mockFAQDatabase);
      expect(result.type).toBe('no-results');
      expect(result.suggestions).toBeDefined();
    });

    it('should return error for invalid input', () => {
      const result = matchQuery('', mockFAQDatabase);
      expect(result.type).toBe('no-results');
    });

    it('should return error for null database', () => {
      const result = matchQuery('test', null);
      expect(result.type).toBe('error');
    });

    it('should return top 3 results maximum', () => {
      const result = matchQuery('cpr', mockFAQDatabase);
      if (result.type === 'results') {
        expect(result.faqs.length).toBeLessThanOrEqual(3);
      }
    });

    it('should match CPR query correctly', () => {
      const result = matchQuery('What is CPR?', mockFAQDatabase);
      expect(result.type).toBe('results');
      expect(result.faqs[0].question).toContain('CPR');
    });
  });

  describe('getPopularFAQs', () => {
    it('should return FAQs sorted by priority', () => {
      const popular = getPopularFAQs(mockFAQDatabase, 2);
      expect(popular.length).toBe(2);
      expect(popular[0].priority).toBeGreaterThanOrEqual(popular[1].priority);
    });

    it('should limit results to requested count', () => {
      const popular = getPopularFAQs(mockFAQDatabase, 1);
      expect(popular.length).toBe(1);
    });

    it('should handle null database', () => {
      const popular = getPopularFAQs(null, 5);
      expect(popular).toEqual([]);
    });
  });

  describe('getCategoryForFAQ', () => {
    it('should return correct category for FAQ', () => {
      const category = getCategoryForFAQ(mockFAQDatabase.faqs[0], mockFAQDatabase);
      expect(category).toBeDefined();
      expect(category.id).toBe('bleeding-control');
    });

    it('should return null for invalid FAQ', () => {
      const category = getCategoryForFAQ(null, mockFAQDatabase);
      expect(category).toBeNull();
    });

    it('should return null for FAQ with non-existent category', () => {
      const fakeFAQ = { ...mockFAQDatabase.faqs[0], categoryId: 'non-existent' };
      const category = getCategoryForFAQ(fakeFAQ, mockFAQDatabase);
      expect(category).toBeNull();
    });
  });

  describe('sanitizeInput', () => {
    it('should remove HTML tags', () => {
      const result = sanitizeInput('<script>alert("xss")</script>Hello');
      expect(result).not.toContain('<script>');
      expect(result).toContain('Hello');
    });

    it('should escape special characters', () => {
      const result = sanitizeInput('Test & <test>');
      expect(result).toContain('&amp;');
      expect(result).toContain('&lt;');
      expect(result).toContain('&gt;');
    });

    it('should handle empty input', () => {
      expect(sanitizeInput('')).toBe('');
      expect(sanitizeInput(null)).toBe('');
      expect(sanitizeInput(undefined)).toBe('');
    });

    it('should escape quotes', () => {
      const result = sanitizeInput('Test "quotes" and \'apostrophes\'');
      expect(result).toContain('&quot;');
      expect(result).toContain('&#x27;');
    });
  });
});
