# Design Document: First Aid Chatbot

## Overview

The First Aid Chatbot is a client-side React component that provides immediate access to critical first aid information through an interactive conversational interface. The chatbot appears as a floating icon in the bottom right corner of the homepage and expands into a chat interface when activated.

The system operates entirely on the client side, using a keyword-based search algorithm to match user queries against a structured FAQ database containing 120 essential first aid questions and answers. This approach ensures instant responses without network latency, which is critical during emergency situations.

**Key Design Principles:**
- **Immediate Access**: No backend dependencies for instant responses
- **Progressive Enhancement**: Lazy-loaded to avoid impacting initial page load
- **Accessibility First**: Full keyboard navigation and screen reader support
- **Mobile Optimized**: Responsive design that works seamlessly on all devices
- **Medical Trust**: Professional design with clear disclaimers and accurate information

## Architecture

### Component Hierarchy

```
HomePage
└── ChatBot (lazy-loaded)
    ├── FloatingIcon
    └── ChatInterface (conditional)
        ├── ChatHeader
        ├── MessageList
        │   ├── WelcomeMessage
        │   ├── SuggestedTopics
        │   └── Message[] (user and bot messages)
        ├── TypingIndicator (conditional)
        └── ChatInput
```

### Data Flow

```mermaid
graph TD
    A[User Opens Chatbot] --> B[Load FAQ Database]
    B --> C[Display Welcome & Suggestions]
    D[User Enters Query] --> E[Query Matcher]
    E --> F[Keyword Extraction]
    F --> G[Search FAQ Database]
    G --> H{Matches Found?}
    H -->|Yes| I[Rank by Relevance]
    H -->|No| J[No Results Message]
    I --> K[Display Top 3 Results]
    K --> L[Update Conversation History]
    J --> L
    L --> M[Scroll to Latest Message]
```

### State Management

The chatbot will use React's built-in state management (useState, useReducer) without external libraries:

- **isOpen**: Boolean controlling chat interface visibility
- **messages**: Array of conversation messages with type (user/bot/system)
- **isTyping**: Boolean for typing indicator display
- **faqDatabase**: Loaded FAQ data structure
- **conversationHistory**: Persisted to sessionStorage for page refresh resilience

## Components and Interfaces

### 1. ChatBot Component (Main Container)

**Purpose**: Root component managing chatbot state and lazy-loading logic

**Props**: None (self-contained)

**State**:
```typescript
interface ChatBotState {
  isOpen: boolean;
  messages: Message[];
  isTyping: boolean;
  faqDatabase: FAQDatabase | null;
  isLoading: boolean;
  error: string | null;
}

interface Message {
  id: string;
  type: 'user' | 'bot' | 'system';
  content: string;
  timestamp: number;
  category?: string;
  faqId?: string;
}
```

**Key Methods**:
- `toggleChat()`: Opens/closes the chat interface
- `handleUserQuery(query: string)`: Processes user input
- `loadFAQDatabase()`: Loads FAQ data on first open
- `addMessage(message: Message)`: Adds message to conversation

### 2. FloatingIcon Component

**Purpose**: Persistent button that opens the chatbot

**Props**:
```typescript
interface FloatingIconProps {
  isOpen: boolean;
  onClick: () => void;
  unreadCount?: number;
}
```

**Styling**:
- Fixed position: bottom-right (20px from edges)
- Size: 60x60px (desktop), 56x56px (mobile)
- Background: Medical red (#DC2626) with white icon
- Shadow: Elevated with subtle shadow for depth
- Animation: Gentle pulse on hover, rotate on open/close

**Accessibility**:
- `role="button"`
- `aria-label="Open first aid chatbot"`
- `aria-expanded={isOpen}`
- Keyboard focusable with visible focus ring

### 3. ChatInterface Component

**Purpose**: Expandable panel containing the conversation

**Props**:
```typescript
interface ChatInterfaceProps {
  isOpen: boolean;
  messages: Message[];
  isTyping: boolean;
  onClose: () => void;
  onSendMessage: (query: string) => void;
  onSuggestedTopicClick: (topic: string) => void;
}
```

**Layout**:
- Width: 380px (desktop), 100vw (mobile)
- Height: 600px max (desktop), 80vh (mobile)
- Position: Fixed bottom-right with 80px bottom offset (above icon)
- Border radius: 12px (top corners only)
- Shadow: Large elevated shadow

**Sections**:
1. **Header** (60px): Title, subtitle, close button
2. **Message Area** (flex-grow): Scrollable conversation
3. **Input Area** (80px): Text input and send button

### 4. MessageList Component

**Purpose**: Displays conversation history with auto-scroll

**Props**:
```typescript
interface MessageListProps {
  messages: Message[];
  isTyping: boolean;
}
```

**Message Rendering**:
- User messages: Right-aligned, blue background (#3B82F6)
- Bot messages: Left-aligned, gray background (#F3F4F6)
- System messages: Centered, yellow background (#FEF3C7)
- Each message includes timestamp (relative format: "Just now", "2m ago")

**Auto-scroll Behavior**:
- Scroll to bottom on new message
- Preserve scroll position if user scrolled up
- Smooth scroll animation (300ms)

### 5. ChatInput Component

**Purpose**: Text input for user queries

**Props**:
```typescript
interface ChatInputProps {
  onSend: (message: string) => void;
  disabled: boolean;
  placeholder?: string;
}
```

**Features**:
- Multi-line textarea with auto-resize (max 4 lines)
- Character limit: 500 characters with counter
- Send button: Disabled when empty or at character limit
- Enter to send, Shift+Enter for new line
- Clear input after sending

**Validation**:
- Trim whitespace before sending
- Reject empty messages
- Sanitize input to prevent XSS

### 6. WelcomeMessage Component

**Purpose**: Initial greeting and instructions

**Content**:
```
👋 Welcome to First Aid Assistant!

I can help you with immediate guidance on:
• Road accidents & emergency response
• Bleeding control & wound care
• CPR & life-saving techniques
• Burns, fractures, and injuries
• Poisoning, choking, and more

⚠️ IMPORTANT: For life-threatening emergencies, 
call 911 immediately. This chatbot provides 
general guidance only.

Try asking a question or select a topic below:
```

### 7. SuggestedTopics Component

**Purpose**: Quick-access buttons for common queries

**Props**:
```typescript
interface SuggestedTopicsProps {
  topics: string[];
  onTopicClick: (topic: string) => void;
}
```

**Default Topics**:
1. "What to do at a road accident?"
2. "How to stop severe bleeding?"
3. "How to perform CPR?"
4. "What to do for burns?"
5. "How to help a choking person?"

**Styling**: Pill-shaped buttons with icons, wrap on multiple lines

## Data Models

### FAQ Database Structure

```typescript
interface FAQDatabase {
  version: string;
  lastUpdated: string;
  categories: FAQCategory[];
  faqs: FAQ[];
}

interface FAQCategory {
  id: string;
  name: string;
  icon: string; // Emoji or icon identifier
  priority: number; // For sorting
  color: string; // Category color for UI
}

interface FAQ {
  id: string;
  categoryId: string;
  question: string;
  answer: string;
  keywords: string[]; // For search matching
  tags: string[]; // Additional metadata
  priority: number; // Higher priority = shown first in ties
  relatedFaqIds: string[]; // For "Related questions"
}
```

**Example FAQ Entry**:
```json
{
  "id": "faq-001",
  "categoryId": "road-accident",
  "question": "What should I do first at a road accident scene?",
  "answer": "1. Ensure scene safety - check for ongoing danger\n2. Call emergency services (911)\n3. Do not move injured unless in immediate danger\n4. Check for breathing and consciousness\n5. Control any severe bleeding\n6. Keep victims warm and calm",
  "keywords": ["road accident", "car crash", "vehicle collision", "accident scene", "first response"],
  "tags": ["immediate-action", "safety", "emergency-call"],
  "priority": 10,
  "relatedFaqIds": ["faq-002", "faq-015", "faq-023"]
}
```

### Query Matching Algorithm

**Purpose**: Match user queries to relevant FAQ entries

**Algorithm Steps**:

1. **Preprocessing**:
   - Convert query to lowercase
   - Remove punctuation and special characters
   - Tokenize into words
   - Remove common stop words ("the", "a", "how", "what", "to", "do", "I")

2. **Keyword Extraction**:
   - Extract significant terms (nouns, verbs, medical terms)
   - Identify emergency keywords (bleeding, choking, unconscious, etc.)

3. **Scoring**:
   For each FAQ entry, calculate relevance score:
   ```
   score = (exact_question_match * 100) +
           (keyword_matches * 10) +
           (tag_matches * 5) +
           (category_match * 3) +
           (priority_bonus)
   ```

4. **Ranking**:
   - Sort FAQs by score (descending)
   - Return top 3 results
   - If top score < 10, return "no results" message

5. **Fallback**:
   - If no matches, suggest most popular FAQs
   - Provide search tips

**Example Implementation**:
```javascript
function matchQuery(query, faqDatabase) {
  const tokens = preprocessQuery(query);
  const scores = faqDatabase.faqs.map(faq => ({
    faq,
    score: calculateScore(tokens, faq)
  }));
  
  scores.sort((a, b) => b.score - a.score);
  
  if (scores[0].score < 10) {
    return {
      type: 'no-results',
      suggestions: getPopularFAQs(faqDatabase, 3)
    };
  }
  
  return {
    type: 'results',
    faqs: scores.slice(0, 3).map(s => s.faq)
  };
}
```

### Response Formatting

**Bot Response Structure**:
```typescript
interface BotResponse {
  type: 'answer' | 'no-results' | 'error';
  content: string;
  faqs?: FAQ[];
  suggestions?: FAQ[];
  category?: FAQCategory;
}
```

**Answer Format**:
```
[Category Icon] [Category Name]

[Answer Text with proper formatting]

Related questions:
• [Related Question 1]
• [Related Question 2]
```

## Error Handling

### Error Scenarios and Responses

1. **FAQ Database Load Failure**:
   - Display: "Unable to load first aid information. Please refresh the page."
   - Action: Provide retry button
   - Fallback: Show emergency contact numbers

2. **Empty Query Submission**:
   - Display: "Please enter a question about first aid."
   - Action: Focus input field
   - No message added to history

3. **Query Too Long (>500 chars)**:
   - Display: "Please keep your question under 500 characters."
   - Action: Show character count in red
   - Prevent submission

4. **Search Algorithm Error**:
   - Display: "Something went wrong. Please try rephrasing your question."
   - Action: Log error to console
   - Fallback: Show suggested topics

5. **No Results Found**:
   - Display: "I couldn't find information on that topic. Try these popular questions:"
   - Action: Show 3 most popular FAQs
   - Suggestion: "Try using keywords like 'bleeding', 'CPR', 'burns', etc."

6. **Session Storage Unavailable**:
   - Graceful degradation: Conversation not persisted
   - No error shown to user
   - Chatbot continues to function normally

### Error Message Component

```typescript
interface ErrorMessageProps {
  type: 'warning' | 'error' | 'info';
  message: string;
  action?: {
    label: string;
    onClick: () => void;
  };
}
```

## Testing Strategy

### Overview

The First Aid Chatbot will be tested using a dual approach combining unit tests for specific scenarios and property-based tests for universal correctness properties. This ensures both concrete functionality and general robustness across diverse inputs.

**Testing Framework**: Jest with React Testing Library for component tests

**Property-Based Testing Library**: fast-check (JavaScript/TypeScript property-based testing)

**Test Configuration**:
- Minimum 100 iterations per property test
- Each property test tagged with feature name and property number
- Unit tests focus on specific examples, edge cases, and integration points
- Property tests verify universal behaviors across randomized inputs

### Unit Testing Focus Areas

1. **Component Rendering**: Verify components render correctly with various props
2. **User Interactions**: Test click handlers, keyboard navigation, form submissions
3. **Edge Cases**: Empty states, error conditions, boundary values
4. **Integration**: Component communication and state updates
5. **Accessibility**: ARIA attributes, keyboard navigation, focus management

### Property-Based Testing Focus Areas

1. **Query Matching**: Universal properties of the search algorithm
2. **Data Integrity**: FAQ database structure and consistency
3. **Input Validation**: Handling of arbitrary user inputs
4. **State Transitions**: Chatbot state changes under various conditions
5. **Response Formatting**: Consistency of bot responses



## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property Reflection

After analyzing all acceptance criteria, I've identified the following areas where properties can be consolidated:

**Consolidation Decisions**:
1. **Toggle behavior (2.1, 2.2, 2.3)**: These can be combined into a single property about state transitions
2. **FAQ data structure (3.2, 3.3, 3.5)**: These all test data completeness and can be combined
3. **Message display (5.2, 5.3)**: These are specific examples, not properties - will be unit tests
4. **Accessibility attributes (8.4)**: This is a universal property covering all interactive elements
5. **Input validation (11.2, 11.3)**: These can be combined into a single property about invalid input rejection

### Properties

**Property 1: Chat Interface Toggle Idempotence**

*For any* chatbot state, toggling the interface open then closed (or closed then open) should return the system to its original state with conversation history preserved.

**Validates: Requirements 2.1, 2.2, 2.3, 2.5**

---

**Property 2: FAQ Database Structural Completeness**

*For all* FAQ entries in the database, each entry must have a valid categoryId, non-empty keywords array, non-empty tags array, and all referenced categories must exist in the categories array.

**Validates: Requirements 3.2, 3.3, 3.5**

---

**Property 3: Query Matching Consistency**

*For any* user query and FAQ database, if the query contains keywords that exactly match an FAQ's keywords, that FAQ must appear in the search results.

**Validates: Requirements 4.1, 4.2**

---

**Property 4: Result Limiting**

*For any* query that matches more than 3 FAQ entries, the system must return exactly 3 results ordered by relevance score.

**Validates: Requirements 4.3**

---

**Property 5: No Results Handling**

*For any* query that produces no matches (score < 10 for all FAQs), the system must return a response of type 'no-results' with suggested alternative FAQs.

**Validates: Requirements 4.4**

---

**Property 6: Response Category Inclusion**

*For any* FAQ returned in search results, the bot response must include the category information associated with that FAQ.

**Validates: Requirements 4.6**

---

**Property 7: Message Chronological Ordering**

*For any* sequence of messages added to the conversation, the messages array must maintain chronological order based on timestamps.

**Validates: Requirements 5.1**

---

**Property 8: Auto-Scroll on New Message**

*For any* chat interface state, when a new message is added, the scroll position must be updated to show the most recent message (unless user has manually scrolled up).

**Validates: Requirements 5.4**

---

**Property 9: Typing Indicator Display**

*For any* chatbot state where isTyping is true, the typing indicator component must be visible in the message list.

**Validates: Requirements 5.6**

---

**Property 10: Suggested Topic Submission**

*For any* suggested topic button, clicking it must trigger the same query submission flow as manually typing and submitting that question.

**Validates: Requirements 6.4**

---

**Property 11: Focus Trap in Modal**

*For any* open chat interface, keyboard tab navigation must cycle through only the interactive elements within the modal, not escape to the page behind.

**Validates: Requirements 8.2**

---

**Property 12: ARIA Labels Completeness**

*For all* interactive elements (buttons, inputs, links) in the chatbot, each must have either an aria-label or aria-labelledby attribute.

**Validates: Requirements 8.4**

---

**Property 13: Client-Side Operation**

*For any* user interaction with the chatbot (opening, querying, closing), no network requests to backend APIs should be made.

**Validates: Requirements 9.1**

---

**Property 14: Invalid Input Rejection**

*For any* input string that is empty (after trimming whitespace) or exceeds 500 characters, the system must prevent submission and display an appropriate validation message.

**Validates: Requirements 11.2, 11.3**

---

**Property 15: Special Character Handling**

*For any* input string containing special characters, emojis, or unicode, the query matcher must process it without throwing errors and return valid results or a no-results response.

**Validates: Requirements 11.5**

---

**Property 16: Serious Condition Disclaimers**

*For all* FAQ entries tagged with "serious" or "life-threatening", the answer text must contain language emphasizing professional medical care (e.g., "seek immediate medical attention", "call 911").

**Validates: Requirements 12.3**

---

### Example-Based Tests (Unit Tests)

The following acceptance criteria are best validated through specific example-based unit tests rather than property-based tests:

**UI Rendering Examples**:
- Floating icon positioning and styling (1.1, 1.2, 1.4, 1.5, 1.6)
- Chat interface dimensions and layout (2.6, 7.1, 7.6)
- Message bubble styling (5.2, 5.3)
- Welcome message content (6.1, 6.2, 6.3, 6.5, 6.6)
- Responsive design breakpoints (7.2, 7.3)
- Accessibility features (8.1, 8.3, 8.5, 8.6)
- Design consistency (10.1, 10.2, 10.4)

**Data and Configuration Examples**:
- FAQ database count (3.1)
- JSON format validation (3.4)
- Database initialization (3.6)
- Code splitting implementation (9.5)
- File size constraint (9.6)
- Metadata presence (12.1, 12.2, 12.5, 12.6)

**Error Handling Examples**:
- Database load failure (11.1)
- Query matcher error (11.4)
- Storage unavailable (11.6)

**Edge Cases**:
- Overflow scrolling (5.5)
- Empty query submission (specific case of Property 14)
- Maximum length query (specific case of Property 14)



## Implementation Details

### Technology Stack

- **Framework**: React 18+ with functional components and hooks
- **Styling**: Tailwind CSS (already used in the project)
- **Icons**: Lucide React or Heroicons (lightweight icon libraries)
- **Testing**: Jest + React Testing Library + fast-check
- **Code Splitting**: React.lazy() and Suspense

### File Structure

```
frontend/src/
├── components/
│   └── ChatBot/
│       ├── index.jsx                 # Main ChatBot component (lazy-loaded)
│       ├── FloatingIcon.jsx          # Floating button
│       ├── ChatInterface.jsx         # Main chat panel
│       ├── ChatHeader.jsx            # Header with title and close
│       ├── MessageList.jsx           # Scrollable message area
│       ├── Message.jsx               # Individual message bubble
│       ├── WelcomeMessage.jsx        # Initial greeting
│       ├── SuggestedTopics.jsx       # Quick topic buttons
│       ├── TypingIndicator.jsx       # Animated typing dots
│       ├── ChatInput.jsx             # Text input area
│       ├── ErrorMessage.jsx          # Error display component
│       └── ChatBot.test.jsx          # Component tests
├── data/
│   └── faqDatabase.json              # 120 FAQ entries
├── utils/
│   ├── queryMatcher.js               # Search algorithm
│   ├── queryMatcher.test.js          # Unit tests
│   └── queryMatcher.property.test.js # Property-based tests
└── pages/
    └── HomePage.jsx                  # Updated to include ChatBot
```

### Integration with HomePage

**Current HomePage.jsx** will be updated to include:

```jsx
import React, { Suspense, lazy } from 'react';

// Lazy load the chatbot to avoid impacting initial page load
const ChatBot = lazy(() => import('../components/ChatBot'));

function HomePage() {
  return (
    <div className="homepage">
      {/* Existing homepage content */}
      
      {/* Chatbot with loading fallback */}
      <Suspense fallback={null}>
        <ChatBot />
      </Suspense>
    </div>
  );
}
```

### State Management Pattern

Using React hooks for local state management:

```jsx
function ChatBot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [isTyping, setIsTyping] = useState(false);
  const [faqDatabase, setFaqDatabase] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  // Load FAQ database on first open
  useEffect(() => {
    if (isOpen && !faqDatabase) {
      loadFAQDatabase();
    }
  }, [isOpen, faqDatabase]);

  // Persist conversation to sessionStorage
  useEffect(() => {
    if (messages.length > 0) {
      try {
        sessionStorage.setItem('chatbot-history', JSON.stringify(messages));
      } catch (e) {
        // Gracefully handle storage errors
        console.warn('Unable to persist chat history:', e);
      }
    }
  }, [messages]);

  // Restore conversation on mount
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem('chatbot-history');
      if (saved) {
        setMessages(JSON.parse(saved));
      }
    } catch (e) {
      // Ignore errors, start fresh
    }
  }, []);

  // ... rest of component logic
}
```

### Query Matching Implementation

**Preprocessing**:
```javascript
function preprocessQuery(query) {
  const stopWords = new Set(['the', 'a', 'an', 'how', 'what', 'when', 'where', 'why', 'do', 'does', 'is', 'are', 'to', 'for', 'of', 'in', 'on', 'at', 'i', 'you', 'should', 'can']);
  
  return query
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ') // Remove punctuation
    .split(/\s+/)
    .filter(word => word.length > 2 && !stopWords.has(word));
}
```

**Scoring**:
```javascript
function calculateScore(queryTokens, faq) {
  let score = 0;
  
  // Exact question match (very high score)
  const questionTokens = preprocessQuery(faq.question);
  const exactMatch = queryTokens.every(token => 
    questionTokens.some(qt => qt.includes(token) || token.includes(qt))
  );
  if (exactMatch) score += 100;
  
  // Keyword matches
  const keywordMatches = queryTokens.filter(token =>
    faq.keywords.some(keyword => 
      keyword.toLowerCase().includes(token) || token.includes(keyword.toLowerCase())
    )
  ).length;
  score += keywordMatches * 10;
  
  // Tag matches
  const tagMatches = queryTokens.filter(token =>
    faq.tags.some(tag => 
      tag.toLowerCase().includes(token) || token.includes(tag.toLowerCase())
    )
  ).length;
  score += tagMatches * 5;
  
  // Priority bonus
  score += faq.priority;
  
  return score;
}
```

### Accessibility Implementation

**Keyboard Navigation**:
```jsx
function ChatInterface({ isOpen, onClose }) {
  const modalRef = useRef(null);
  
  // Focus trap
  useEffect(() => {
    if (!isOpen) return;
    
    const modal = modalRef.current;
    const focusableElements = modal.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];
    
    function handleTab(e) {
      if (e.key !== 'Tab') return;
      
      if (e.shiftKey) {
        if (document.activeElement === firstElement) {
          lastElement.focus();
          e.preventDefault();
        }
      } else {
        if (document.activeElement === lastElement) {
          firstElement.focus();
          e.preventDefault();
        }
      }
    }
    
    modal.addEventListener('keydown', handleTab);
    firstElement?.focus();
    
    return () => modal.removeEventListener('keydown', handleTab);
  }, [isOpen]);
  
  // Escape to close
  useEffect(() => {
    function handleEscape(e) {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    }
    
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);
  
  return (
    <div
      ref={modalRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="chatbot-title"
      className="chat-interface"
    >
      {/* ... */}
    </div>
  );
}
```

**ARIA Live Regions**:
```jsx
function MessageList({ messages }) {
  return (
    <div 
      className="message-list"
      role="log"
      aria-live="polite"
      aria-atomic="false"
    >
      {messages.map(message => (
        <Message key={message.id} {...message} />
      ))}
    </div>
  );
}
```

### Performance Optimizations

1. **Lazy Loading**: ChatBot component loaded only when needed
2. **Memoization**: Use React.memo for Message components to prevent unnecessary re-renders
3. **Debouncing**: Debounce search input if implementing live search suggestions
4. **Virtual Scrolling**: Not needed for typical conversation lengths (<100 messages)
5. **Code Splitting**: FAQ database loaded asynchronously on first open

### Mobile Considerations

**Responsive Breakpoints**:
```css
/* Desktop */
.chat-interface {
  width: 380px;
  height: 600px;
  bottom: 80px;
  right: 20px;
}

/* Tablet */
@media (max-width: 768px) {
  .chat-interface {
    width: 90vw;
    height: 70vh;
    right: 5vw;
  }
}

/* Mobile */
@media (max-width: 640px) {
  .chat-interface {
    width: 100vw;
    height: 80vh;
    bottom: 0;
    right: 0;
    border-radius: 12px 12px 0 0;
  }
  
  .floating-icon {
    width: 56px;
    height: 56px;
    bottom: 16px;
    right: 16px;
  }
}
```

**Keyboard Handling**:
```jsx
function ChatInput({ onSend }) {
  const [value, setValue] = useState('');
  const textareaRef = useRef(null);
  
  // Adjust for mobile keyboard
  useEffect(() => {
    function handleResize() {
      if (window.visualViewport) {
        const viewport = window.visualViewport;
        const offset = window.innerHeight - viewport.height;
        document.documentElement.style.setProperty(
          '--keyboard-offset',
          `${offset}px`
        );
      }
    }
    
    window.visualViewport?.addEventListener('resize', handleResize);
    return () => window.visualViewport?.removeEventListener('resize', handleResize);
  }, []);
  
  // ... rest of component
}
```

## Security Considerations

### Input Sanitization

All user input must be sanitized to prevent XSS attacks:

```javascript
function sanitizeInput(input) {
  // Remove HTML tags
  const withoutTags = input.replace(/<[^>]*>/g, '');
  
  // Escape special characters
  const escaped = withoutTags
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;');
  
  return escaped;
}
```

### Content Security

- FAQ database is static JSON, no user-generated content
- No eval() or innerHTML usage
- All dynamic content rendered through React (automatic escaping)
- No external script loading

### Data Privacy

- No personal data collected or transmitted
- Conversation history stored only in sessionStorage (cleared on browser close)
- No analytics or tracking for chatbot interactions
- No cookies used

## Deployment Considerations

### Build Process

1. FAQ database included in build as static asset
2. ChatBot component code-split into separate chunk
3. Minification and tree-shaking applied
4. Gzip compression for FAQ JSON file

### Browser Compatibility

- Modern browsers (Chrome, Firefox, Safari, Edge) - last 2 versions
- Mobile browsers (iOS Safari, Chrome Mobile)
- Graceful degradation for older browsers (chatbot hidden if not supported)

### Monitoring

- Console logging for errors (development only)
- Error boundaries to catch React errors
- Fallback UI for component failures

