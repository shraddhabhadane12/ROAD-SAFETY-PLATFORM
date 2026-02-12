# Design Document: EmergencyQR

## Overview

EmergencyQR is a full-stack web application that provides instant access to medical information during road accident emergencies through QR code scanning. The system consists of three main components:

1. **User-Facing Web Application**: React-based frontend for registration, profile management, and QR code generation
2. **Public Emergency Interface**: Mobile-optimized pages for QR scanning and emergency alert triggering
3. **Authority Dashboard**: Real-time monitoring interface for emergency response coordination

The architecture follows a client-server model with RESTful APIs, JWT-based authentication, and real-time updates for the authority dashboard. The system prioritizes mobile performance, reliability during emergencies, and zero-friction access (no app installation required).

### Key Design Principles

- **Mobile-First**: 90% of users will access via smartphones during emergencies
- **Zero Friction**: QR scanning works with native camera apps (no download required)
- **Fail-Safe**: Critical operations (SMS, alerts) must succeed even under poor network conditions
- **Real-Time**: Authority dashboard updates live without manual refresh
- **Hackathon-Ready**: Simple deployment, free tier services, demo-optimized

## Architecture

### System Architecture

```
┌─────────────────┐         ┌──────────────────┐         ┌─────────────────┐
│   React SPA     │◄───────►│   Express API    │◄───────►│  MongoDB Atlas  │
│  (Vercel)       │  HTTPS  │   (Render)       │         │   (Free Tier)   │
└─────────────────┘         └──────────────────┘         └─────────────────┘
        │                            │
        │                            ├──────────► Twilio SMS API
        │                            │
        └────────────────────────────┴──────────► Google Maps API
```

### Technology Stack

**Frontend:**
- React 18 with Vite (fast builds for hackathon)
- TailwindCSS for rapid UI development
- React Router for navigation
- Axios for API calls
- React-Toastify for notifications
- Google Maps JavaScript API for dashboard

**Backend:**
- Node.js 18+ with Express
- MongoDB with Mongoose ODM
- JWT (jsonwebtoken) for authentication
- bcrypt for password hashing
- Twilio SDK for SMS
- qrcode library for QR generation
- cors for cross-origin requests

**Deployment:**
- Frontend: Vercel (automatic deployments from Git)
- Backend: Render (free tier with persistent storage)
- Database: MongoDB Atlas (free M0 cluster)

### Data Flow

**Registration Flow:**
```
User → Frontend → POST /api/auth/register → Backend → MongoDB
                                                ↓
                                          Hash Password
                                                ↓
                                          Store User
                                                ↓
                                          Return JWT
```

**Emergency Alert Flow:**
```
Bystander → Scan QR → GET /api/qr/emergency/:token → Backend → MongoDB
                                                         ↓
                                                   Fetch Profile
                                                         ↓
                                                   Display Info
                                                         ↓
Click Alert → POST /api/alert/trigger → Backend → Create Alert
                                           ↓
                                      Twilio SMS API
                                           ↓
                                    Send to Contacts
                                           ↓
                                    Return Success
```

## Components and Interfaces

### Frontend Components

#### 1. Authentication Components

**RegisterPage**
- Input fields: name, email, phone, password, confirmPassword
- Validation: email format, password strength (min 8 chars), phone format (10 digits)
- API call: POST /api/auth/register
- Success: Redirect to medical profile creation
- Error: Display toast notification

**LoginPage**
- Input fields: email, password
- API call: POST /api/auth/login
- Success: Store JWT in localStorage, redirect to dashboard
- Error: Display error message

#### 2. Medical Profile Components

**MedicalProfileForm**
- Blood type dropdown (8 options)
- Allergies: Dynamic text input array (add/remove)
- Medications: Dynamic text input array (add/remove)
- Conditions: Dynamic text input array (add/remove)
- Emergency contacts: 2 contact forms (name, phone, relationship)
- Validation: Required fields, phone format
- API call: POST /api/profile/create or PATCH /api/profile/update

**QRCodeDisplay**
- Shows generated QR code image (400x400px)
- Download button (triggers browser download)
- Print button (opens print dialog)
- Regenerate button (creates new token)

#### 3. Emergency Response Components

**EmergencyInfoPage**
- URL: /emergency/:token
- Displays: Victim name, blood type, allergies, medications, conditions
- Emergency contacts section with phone numbers (clickable tel: links)
- Large red "🚨 EMERGENCY ALERT" button (60px height)
- Mobile-optimized layout

**EmergencyAlertTrigger**
- Captures GPS location using browser Geolocation API
- Shows loading state during SMS sending
- Displays success confirmation with alert number
- Shows SMS delivery status
- Error handling for location denial or SMS failure

#### 4. Authority Dashboard Components

**AuthorityLogin**
- Separate login page for authorities
- API call: POST /api/auth/authority/login
- Stores authority JWT with role claim

**DashboardMap**
- Google Maps component with custom markers
- Red markers for active alerts
- Yellow markers for dispatched alerts
- Click handler opens alert details popup
- Auto-refresh every 10 seconds for new alerts

**AlertDetailsPopup**
- Modal overlay showing victim information
- Alert metadata: number, timestamp, location coordinates
- Action buttons: "Dispatch Ambulance", "Mark Resolved"
- Status badge (active/dispatched/resolved)

### Backend API Endpoints

#### Authentication Routes (`/api/auth`)

**POST /api/auth/register**
```typescript
Request: {
  name: string,
  email: string,
  phone: string,
  password: string
}

Response: {
  success: boolean,
  token: string,
  user: {
    id: string,
    name: string,
    email: string
  }
}
```

**POST /api/auth/login**
```typescript
Request: {
  email: string,
  password: string
}

Response: {
  success: boolean,
  token: string,
  user: {
    id: string,
    name: string,
    email: string
  }
}
```

**POST /api/auth/authority/login**
```typescript
Request: {
  email: string,
  password: string
}

Response: {
  success: boolean,
  token: string,
  authority: {
    id: string,
    name: string,
    role: "authority"
  }
}
```

#### Medical Profile Routes (`/api/profile`)

**POST /api/profile/create** (JWT protected)
```typescript
Request: {
  bloodType: string,
  allergies: string[],
  medications: string[],
  conditions: string[],
  emergencyContacts: [{
    name: string,
    phone: string,
    relationship: string
  }]
}

Response: {
  success: boolean,
  profile: MedicalProfile
}
```

**PATCH /api/profile/update** (JWT protected)
```typescript
Request: Same as create

Response: {
  success: boolean,
  profile: MedicalProfile
}
```

#### QR Code Routes (`/api/qr`)

**POST /api/qr/generate** (JWT protected)
```typescript
Request: {} (user ID from JWT)

Response: {
  success: boolean,
  qrToken: string,
  qrImageUrl: string (base64 data URL)
}
```

**GET /api/qr/emergency/:token** (Public)
```typescript
Response: {
  success: boolean,
  victim: {
    name: string,
    bloodType: string,
    allergies: string[],
    medications: string[],
    conditions: string[]
  },
  emergencyContacts: [{
    name: string,
    phone: string,
    relationship: string
  }],
  qrToken: string
}
```

#### Emergency Alert Routes (`/api/alert`)

**POST /api/alert/trigger** (Public)
```typescript
Request: {
  qrToken: string,
  location: {
    lat: number,
    lng: number
  }
}

Response: {
  success: boolean,
  alertNumber: string,
  smsStatus: {
    sent: number,
    failed: number
  }
}
```

#### Authority Dashboard Routes (`/api/dashboard`)

**GET /api/dashboard/alerts** (Authority JWT protected)
```typescript
Response: {
  success: boolean,
  alerts: [{
    id: string,
    alertNumber: string,
    location: { lat: number, lng: number },
    timestamp: string,
    status: string,
    victim: {
      name: string,
      bloodType: string,
      allergies: string[],
      medications: string[],
      conditions: string[]
    },
    emergencyContacts: [...]
  }]
}
```

**PATCH /api/dashboard/alerts/:id/dispatch** (Authority JWT protected)
```typescript
Response: {
  success: boolean,
  alert: Alert
}
```

**PATCH /api/dashboard/alerts/:id/resolve** (Authority JWT protected)
```typescript
Response: {
  success: boolean,
  alert: Alert
}
```

## Data Models

### User Model (MongoDB Schema)

```javascript
{
  _id: ObjectId,
  name: String (required, trim),
  email: String (required, unique, lowercase, trim),
  phone: String (required, match: /^[0-9]{10}$/),
  password: String (required, hashed with bcrypt),
  role: String (enum: ['user', 'authority'], default: 'user'),
  createdAt: Date (default: Date.now),
  updatedAt: Date
}

Indexes:
- email: unique
- phone: non-unique
```

### MedicalProfile Model

```javascript
{
  _id: ObjectId,
  userId: ObjectId (ref: 'User', required, unique),
  bloodType: String (required, enum: ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-']),
  allergies: [String] (default: []),
  medications: [String] (default: []),
  conditions: [String] (default: []),
  emergencyContacts: [{
    name: String (required),
    phone: String (required, match: /^[0-9]{10}$/),
    relationship: String (required)
  }] (validate: min 1, max 5),
  createdAt: Date (default: Date.now),
  updatedAt: Date
}

Indexes:
- userId: unique
```

### QRCode Model

```javascript
{
  _id: ObjectId,
  token: String (required, unique, length: 32, index: true),
  userId: ObjectId (ref: 'User', required),
  qrImageUrl: String (required, base64 data URL),
  isActive: Boolean (default: true),
  createdAt: Date (default: Date.now)
}

Indexes:
- token: unique
- userId: non-unique
```

### EmergencyAlert Model

```javascript
{
  _id: ObjectId,
  alertNumber: String (required, unique, format: 'A001', 'A002', etc.),
  qrToken: String (required, ref: 'QRCode.token'),
  location: {
    lat: Number (required, min: -90, max: 90),
    lng: Number (required, min: -180, max: 180)
  },
  status: String (required, enum: ['active', 'dispatched', 'resolved'], default: 'active'),
  timestamp: Date (default: Date.now),
  dispatchedAt: Date (optional),
  resolvedAt: Date (optional),
  smsDeliveryStatus: {
    sent: Number (default: 0),
    failed: Number (default: 0)
  }
}

Indexes:
- alertNumber: unique
- qrToken: non-unique
- status: non-unique (for filtering active alerts)
- timestamp: descending (for sorting)
```

### Validation Rules

**Password Requirements:**
- Minimum 8 characters
- Must contain at least one letter and one number
- Hashed using bcrypt with salt rounds = 10

**Phone Number Format:**
- Exactly 10 digits
- No spaces or special characters
- Regex: `/^[0-9]{10}$/`

**Email Format:**
- Standard email validation
- Converted to lowercase before storage
- Trimmed of whitespace

**Blood Type Validation:**
- Must be one of: A+, A-, B+, B-, O+, O-, AB+, AB-
- Case-sensitive

**Emergency Contacts:**
- Minimum 1 contact required
- Maximum 5 contacts allowed
- Each contact must have name, phone, and relationship

**GPS Coordinates:**
- Latitude: -90 to 90
- Longitude: -180 to 180
- Precision: 6 decimal places


## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: User Registration Creates Valid Accounts

*For any* valid registration data (name, email, phone, password), creating a user account should result in a stored user record with a hashed password (not plaintext) and all submitted fields preserved.

**Validates: Requirements 1.1, 1.5**

### Property 2: Valid Login Returns JWT Token

*For any* registered user with valid credentials, attempting to login should return a JWT token that can be decoded to reveal the user's ID and email.

**Validates: Requirements 1.3**

### Property 3: Invalid Credentials Rejected

*For any* login attempt with credentials that don't match a registered user, the system should reject the login and return an authentication error.

**Validates: Requirements 1.4**

### Property 4: Medical Profile Storage Preserves Data

*For any* valid medical profile data (blood type, allergies, medications, conditions, emergency contacts), storing the profile should result in a retrievable record with all fields exactly matching the input.

**Validates: Requirements 2.1, 2.3**

### Property 5: Blood Type Validation

*For any* string that is not in the set {A+, A-, B+, B-, O+, O-, AB+, AB-}, attempting to create a medical profile with that blood type should be rejected with a validation error.

**Validates: Requirements 2.4**

### Property 6: QR Code Generation Creates Valid Tokens

*For any* authenticated user with a medical profile, generating a QR code should create a unique 32-character token, encode it in a URL, produce a PNG image of at least 400x400px, and link the token to the user's medical profile.

**Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5**

### Property 7: QR Token Retrieval Returns Complete Profile

*For any* valid QR token, fetching the emergency information should return the complete medical profile (blood type, allergies, medications, conditions) and all emergency contact information (names, phones, relationships).

**Validates: Requirements 4.2, 4.3**

### Property 8: Invalid QR Tokens Return Errors

*For any* string that is not a valid QR token in the database, attempting to fetch emergency information should return an error message.

**Validates: Requirements 4.4**

### Property 9: Emergency Alert Creation

*For any* valid QR token and GPS coordinates, triggering an emergency alert should create an alert record with a unique alert number, the token, location, timestamp, and status set to "active".

**Validates: Requirements 5.2, 5.5**

### Property 10: SMS Notification Content

*For any* emergency alert, the SMS messages sent to emergency contacts should include the victim's name, a Google Maps link with the accident coordinates, and the alert timestamp.

**Validates: Requirements 5.3, 6.2**

### Property 11: SMS Delivery Status Reporting

*For any* emergency alert with multiple emergency contacts, after attempting SMS delivery, the system should return a delivery status indicating the count of successfully sent and failed messages.

**Validates: Requirements 6.5**

### Property 12: Authority JWT Contains Role

*For any* valid authority login, the returned JWT token should contain role information in its payload that identifies the user as an authority.

**Validates: Requirements 7.1, 7.4**

### Property 13: Authority Role Validation

*For any* request to dashboard endpoints with a JWT token that does not contain the authority role, the system should reject the request with an authorization error.

**Validates: Requirements 7.5**

### Property 14: Invalid Authority Credentials Rejected

*For any* authority login attempt with invalid credentials, the system should reject the login and return an authentication error.

**Validates: Requirements 7.2**

### Property 15: Alert Retrieval Filtering

*For any* request to fetch dashboard alerts, the system should return only alerts with status "active" or "dispatched", and each alert should include alert number, timestamp, location, status, victim profile, and emergency contacts.

**Validates: Requirements 8.4, 8.5**

### Property 16: Alert Status Transitions with Timestamps

*For any* alert in "active" status, updating it to "dispatched" should record a dispatch timestamp, and updating to "resolved" should record a resolution timestamp, with the status change persisted correctly.

**Validates: Requirements 9.1, 9.2**

### Property 17: Resolved Alerts Excluded from Active List

*For any* alert that has been marked as "resolved", fetching the active alerts list should not include that alert.

**Validates: Requirements 9.3**

### Property 18: Profile Validation Before Storage

*For any* medical profile data missing required fields (blood type or at least one emergency contact), attempting to store the profile should be rejected with a validation error.

**Validates: Requirements 12.2**

### Property 19: Automatic Timestamp Generation

*For any* database record creation (user, profile, QR code, alert), the stored record should automatically include a createdAt timestamp that is within 1 second of the current time.

**Validates: Requirements 12.3**

## Error Handling

### Error Categories

**1. Validation Errors (400 Bad Request)**
- Invalid email format
- Password too short (< 8 characters)
- Invalid phone number format (not 10 digits)
- Invalid blood type
- Missing required fields
- Invalid GPS coordinates (out of range)

**2. Authentication Errors (401 Unauthorized)**
- Invalid login credentials
- Missing JWT token
- Expired JWT token
- Invalid JWT signature

**3. Authorization Errors (403 Forbidden)**
- Non-authority user accessing dashboard endpoints
- User accessing another user's profile

**4. Not Found Errors (404 Not Found)**
- Invalid QR token
- Alert ID not found
- User not found

**5. Conflict Errors (409 Conflict)**
- Email already registered
- Duplicate QR token (should retry generation)

**6. External Service Errors (502 Bad Gateway)**
- Twilio SMS API failure
- Google Maps API failure
- MongoDB connection failure

**7. Server Errors (500 Internal Server Error)**
- Unexpected exceptions
- Database query failures
- Password hashing failures

### Error Response Format

All API errors follow a consistent format:

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error message",
    "details": {} // Optional additional context
  }
}
```

### Error Handling Strategies

**Frontend Error Handling:**
- Display toast notifications for all API errors
- Show field-specific validation errors inline
- Provide retry buttons for transient failures
- Log errors to console for debugging
- Graceful degradation (e.g., if GPS fails, allow manual location entry)

**Backend Error Handling:**
- Wrap all async operations in try-catch blocks
- Log all errors with timestamps and request context
- Return appropriate HTTP status codes
- Never expose internal error details (stack traces) to clients
- Implement retry logic for external API calls (3 attempts with exponential backoff)

**SMS Delivery Failures:**
- Continue sending to remaining contacts if one fails
- Log failed deliveries with contact phone numbers
- Return partial success status to frontend
- Display warning to bystander if some SMS failed

**Database Failures:**
- Implement connection pooling with automatic reconnection
- Use transactions for multi-document operations
- Rollback on partial failures
- Return 503 Service Unavailable if database is down

**GPS Location Failures:**
- Detect if browser denies geolocation permission
- Provide fallback manual location entry
- Show clear error message explaining why location is needed
- Allow alert to proceed with approximate location if exact GPS unavailable

## Testing Strategy

### Dual Testing Approach

The EmergencyQR system will use both unit tests and property-based tests to ensure comprehensive correctness:

- **Unit Tests**: Verify specific examples, edge cases, and error conditions
- **Property Tests**: Verify universal properties across all inputs using randomized test data

Both testing approaches are complementary and necessary. Unit tests catch concrete bugs in specific scenarios, while property tests verify general correctness across a wide range of inputs.

### Property-Based Testing Configuration

**Library Selection:**
- **JavaScript/Node.js**: Use `fast-check` library for property-based testing
- **Minimum Iterations**: Configure each property test to run 100 iterations (due to randomization)
- **Test Tagging**: Each property test must include a comment referencing the design document property

**Tag Format:**
```javascript
// Feature: emergency-qr, Property 1: User Registration Creates Valid Accounts
```

**Property Test Structure:**
Each correctness property from the design document must be implemented as a single property-based test. The test should:
1. Generate random valid inputs using fast-check arbitraries
2. Execute the system operation
3. Assert the property holds for the generated inputs
4. Run for minimum 100 iterations

### Unit Testing Strategy

**Focus Areas for Unit Tests:**
- Specific edge cases (empty strings, boundary values)
- Error conditions (duplicate emails, invalid tokens)
- Integration points (Twilio API mocking, MongoDB mocking)
- Specific examples that demonstrate correct behavior

**Avoid Over-Testing:**
- Don't write many unit tests for scenarios covered by property tests
- Property tests already cover "works for all valid inputs"
- Unit tests should focus on specific examples and error cases

### Test Coverage Goals

**Backend API Routes:**
- 100% coverage of authentication routes
- 100% coverage of medical profile routes
- 100% coverage of QR code generation
- 100% coverage of emergency alert triggering
- 100% coverage of authority dashboard routes

**Frontend Components:**
- Critical user flows (registration, QR generation, emergency alert)
- Form validation logic
- Error handling and toast notifications
- GPS location capture

**Integration Tests:**
- End-to-end registration → profile → QR generation flow
- End-to-end QR scan → alert trigger → SMS delivery flow
- Authority dashboard alert management flow

### Testing Tools

**Backend:**
- Jest for test runner
- Supertest for API endpoint testing
- fast-check for property-based testing
- MongoDB Memory Server for database testing
- Sinon for mocking external APIs (Twilio, Google Maps)

**Frontend:**
- Vitest for test runner
- React Testing Library for component testing
- Mock Service Worker (MSW) for API mocking
- fast-check for property-based testing of utility functions

### Hackathon Testing Priorities

Given the 48-hour constraint, prioritize testing in this order:

1. **Critical Path Property Tests** (Priority 1):
   - User registration and authentication
   - QR code generation and retrieval
   - Emergency alert triggering
   - SMS delivery

2. **Error Handling Unit Tests** (Priority 2):
   - Invalid credentials
   - Invalid QR tokens
   - Validation errors

3. **Integration Tests** (Priority 3):
   - End-to-end flows
   - External API integration

4. **Frontend Tests** (Priority 4):
   - Component rendering
   - Form validation

### Demo Testing Checklist

Before the demo, manually test:
- [ ] Register new user on judge's phone
- [ ] Create medical profile
- [ ] Generate QR code
- [ ] Scan QR with iPhone camera
- [ ] Scan QR with Android camera
- [ ] Trigger emergency alert
- [ ] Verify SMS received on real phone
- [ ] Login to authority dashboard
- [ ] Verify alert appears on map
- [ ] Dispatch and resolve alert
- [ ] Test on slow 3G network
- [ ] Test with poor GPS signal
- [ ] Verify all error messages are clear

### Continuous Testing During Development

- Run property tests after each feature implementation
- Run full test suite before each Git commit
- Use GitHub Actions for automated testing on push
- Monitor test execution time (keep under 30 seconds for fast iteration)
