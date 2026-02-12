# Implementation Plan: EmergencyQR

## Overview

This implementation plan breaks down the EmergencyQR system into discrete coding tasks optimized for a 48-hour hackathon sprint. The approach prioritizes the critical path (user registration → medical profile → QR generation → emergency scanning → SMS alerts) before adding the authority dashboard. Each task builds incrementally with testing integrated throughout to catch errors early.

The implementation uses JavaScript/TypeScript with React (frontend) and Node.js/Express (backend), deployed to Vercel and Render respectively.

## Tasks

- [x] 1. Initialize project structure and dependencies
  - Create backend folder with Express, MongoDB, JWT, bcrypt, Twilio, qrcode dependencies
  - Create frontend folder with React, Vite, TailwindCSS, React Router, Axios dependencies
  - Set up environment variable templates (.env.example)
  - Configure CORS for cross-origin requests
  - Set up MongoDB connection with Mongoose
  - _Requirements: 13.1, 13.2, 13.5_

- [x] 2. Implement user authentication backend
  - [x] 2.1 Create User model with Mongoose schema
    - Define schema with name, email, phone, password, role, timestamps
    - Add email uniqueness constraint and indexes
    - Implement password hashing with bcrypt (10 salt rounds)
    - _Requirements: 1.1, 1.5_
  
  - [x] 2.2 Write property test for user registration
    - **Property 1: User Registration Creates Valid Accounts**
    - **Validates: Requirements 1.1, 1.5**
  
  - [x] 2.3 Create POST /api/auth/register endpoint
    - Validate input fields (email format, phone format, password length)
    - Check for duplicate email
    - Hash password before storage
    - Create user record
    - Generate and return JWT token
    - _Requirements: 1.1, 1.2, 1.5_
  
  - [x] 2.4 Write unit test for duplicate email rejection
    - Test that registering with existing email returns 409 error
    - _Requirements: 1.2_
  
  - [x] 2.5 Create POST /api/auth/login endpoint
    - Validate credentials against database
    - Compare hashed passwords with bcrypt
    - Generate and return JWT token on success
    - Return 401 error on invalid credentials
    - _Requirements: 1.3, 1.4_
  
  - [x] 2.6 Write property test for valid login
    - **Property 2: Valid Login Returns JWT Token**
    - **Validates: Requirements 1.3**
  
  - [x] 2.7 Write property test for invalid credentials
    - **Property 3: Invalid Credentials Rejected**
    - **Validates: Requirements 1.4**

- [-] 3. Implement medical profile backend
  - [x] 3.1 Create MedicalProfile model with Mongoose schema
    - Define schema with userId ref, bloodType enum, allergies, medications, conditions, emergencyContacts
    - Add validation for blood type (8 valid options)
    - Add validation for emergency contacts (min 1, max 5)
    - Add userId uniqueness constraint
    - _Requirements: 2.1, 2.2, 2.4, 2.5_
  
  - [x] 3.2 Write property test for profile storage
    - **Property 4: Medical Profile Storage Preserves Data**
    - **Validates: Requirements 2.1, 2.3**
  
  - [x] 3.3 Write property test for blood type validation
    - **Property 5: Blood Type Validation**
    - **Validates: Requirements 2.4**
  
  - [x] 3.4 Create POST /api/profile/create endpoint (JWT protected)
    - Extract userId from JWT token
    - Validate all required fields
    - Validate blood type against enum
    - Validate emergency contacts (min 1, phone format)
    - Create medical profile record
    - _Requirements: 2.1, 2.2, 2.4, 2.5_
  
  - [x] 3.5 Create PATCH /api/profile/update endpoint (JWT protected)
    - Extract userId from JWT token
    - Find existing profile by userId
    - Validate updated fields
    - Replace profile data with new values
    - _Requirements: 2.3_
  
  - [x] 3.6 Write unit test for missing required fields
    - Test that profiles without emergency contacts are rejected
    - _Requirements: 2.5_

- [-] 4. Implement QR code generation backend
  - [x] 4.1 Create QRCode model with Mongoose schema
    - Define schema with token (32 chars, unique), userId ref, qrImageUrl, isActive, timestamps
    - Add unique index on token field
    - _Requirements: 3.1, 3.2_
  
  - [x] 4.2 Create POST /api/qr/generate endpoint (JWT protected)
    - Extract userId from JWT token
    - Generate random 32-character token using crypto
    - Check for token collision (retry if exists)
    - Encode URL with token: `https://[frontend-url]/emergency/${token}`
    - Generate QR code PNG image (400x400px) using qrcode library
    - Convert image to base64 data URL
    - Store QRCode record with token, userId, qrImageUrl
    - Return token and qrImageUrl
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5_
  
  - [x] 4.3 Write property test for QR code generation
    - **Property 6: QR Code Generation Creates Valid Tokens**
    - **Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5**

- [x] 5. Checkpoint - Backend authentication and QR generation complete
  - Ensure all tests pass, ask the user if questions arise.

- [x] 6. Implement emergency information retrieval backend
  - [x] 6.1 Create GET /api/qr/emergency/:token endpoint (public)
    - Find QRCode by token
    - Return 404 if token not found
    - Populate userId to get user name
    - Find MedicalProfile by userId
    - Return victim info (name, bloodType, allergies, medications, conditions)
    - Return emergencyContacts (name, phone, relationship)
    - _Requirements: 4.2, 4.3, 4.4_
  
  - [x] 6.2 Write property test for QR token retrieval
    - **Property 7: QR Token Retrieval Returns Complete Profile**
    - **Validates: Requirements 4.2, 4.3**
  
  - [x] 6.3 Write property test for invalid tokens
    - **Property 8: Invalid QR Tokens Return Errors**
    - **Validates: Requirements 4.4**

- [x] 7. Implement emergency alert system backend
  - [x] 7.1 Create EmergencyAlert model with Mongoose schema
    - Define schema with alertNumber, qrToken, location (lat/lng), status enum, timestamps
    - Add validation for GPS coordinates (lat: -90 to 90, lng: -180 to 180)
    - Add indexes on alertNumber (unique), qrToken, status
    - Implement auto-increment for alertNumber (A001, A002, etc.)
    - _Requirements: 5.2, 5.5_
  
  - [x] 7.2 Set up Twilio SMS integration
    - Install Twilio SDK
    - Configure Twilio credentials from environment variables
    - Create SMS service module with sendSMS function
    - Implement retry logic (3 attempts with exponential backoff)
    - _Requirements: 6.4_
  
  - [x] 7.3 Create POST /api/alert/trigger endpoint (public)
    - Validate qrToken and location in request body
    - Find QRCode and populate user and medical profile
    - Generate unique alert number (query max alertNumber and increment)
    - Create EmergencyAlert record with status "active"
    - Format SMS message with victim name, Google Maps link, timestamp
    - Send SMS to all emergency contacts using Twilio
    - Track sent/failed counts
    - Return alert number and SMS delivery status
    - _Requirements: 5.2, 5.3, 5.5, 6.2, 6.5_
  
  - [x] 7.4 Write property test for emergency alert creation
    - **Property 9: Emergency Alert Creation**
    - **Validates: Requirements 5.2, 5.5**
  
  - [x] 7.5 Write property test for SMS content
    - **Property 10: SMS Notification Content**
    - **Validates: Requirements 5.3, 6.2**
  
  - [x] 7.6 Write property test for SMS delivery status
    - **Property 11: SMS Delivery Status Reporting**
    - **Validates: Requirements 6.5**
  
  - [x] 7.7 Write unit test for SMS partial failure
    - Mock Twilio to fail for one contact, succeed for others
    - Verify system continues and returns partial success
    - _Requirements: 6.3_

- [ ] 8. Implement authority authentication backend
  - [x] 8.1 Create POST /api/auth/authority/login endpoint
    - Validate credentials against User model with role "authority"
    - Generate JWT token with role claim in payload
    - Return token with authority user info
    - _Requirements: 7.1, 7.4_
  
  - [x] 8.2 Create JWT middleware for authority role validation
    - Extract and verify JWT token from Authorization header
    - Decode token and check for "authority" role in payload
    - Return 403 error if role is not "authority"
    - Attach user info to request object
    - _Requirements: 7.5_
  
  - [x] 8.3 Write property test for authority JWT
    - **Property 12: Authority JWT Contains Role**
    - **Validates: Requirements 7.1, 7.4**
  
  - [x] 8.4 Write property test for authority role validation
    - **Property 13: Authority Role Validation**
    - **Validates: Requirements 7.5**
  
  - [x] 8.5 Write property test for invalid authority credentials
    - **Property 14: Invalid Authority Credentials Rejected**
    - **Validates: Requirements 7.2**

- [ ] 9. Implement authority dashboard backend
  - [x] 9.1 Create GET /api/dashboard/alerts endpoint (authority JWT protected)
    - Apply authority middleware
    - Query EmergencyAlert with status "active" or "dispatched"
    - Populate qrToken to get user and medical profile
    - Return alerts with all required fields (alertNumber, location, timestamp, status, victim, contacts)
    - _Requirements: 8.4, 8.5_
  
  - [x] 9.2 Write property test for alert retrieval filtering
    - **Property 15: Alert Retrieval Filtering**
    - **Validates: Requirements 8.4, 8.5**
  
  - [x] 9.3 Create PATCH /api/dashboard/alerts/:id/dispatch endpoint (authority JWT protected)
    - Apply authority middleware
    - Find alert by ID
    - Update status to "dispatched"
    - Set dispatchedAt timestamp
    - Return updated alert
    - _Requirements: 9.1_
  
  - [x] 9.4 Create PATCH /api/dashboard/alerts/:id/resolve endpoint (authority JWT protected)
    - Apply authority middleware
    - Find alert by ID
    - Update status to "resolved"
    - Set resolvedAt timestamp
    - Return updated alert
    - _Requirements: 9.2_
  
  - [x] 9.5 Write property test for status transitions
    - **Property 16: Alert Status Transitions with Timestamps**
    - **Validates: Requirements 9.1, 9.2**
  
  - [x] 9.6 Write property test for resolved alert exclusion
    - **Property 17: Resolved Alerts Excluded from Active List**
    - **Validates: Requirements 9.3**
  
  - [x] 9.7 Write unit test for invalid status transitions
    - Test that resolved alerts cannot be changed back to active
    - _Requirements: 9.4_

- [x] 10. Checkpoint - Backend API complete
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 11. Implement frontend authentication pages
  - [x] 11.1 Set up React Router with routes
    - Create routes: /, /register, /login, /dashboard, /emergency/:token, /authority/login, /authority/dashboard
    - Set up protected route wrapper for authenticated pages
    - _Requirements: 1.1, 1.3_
  
  - [x] 11.2 Create RegisterPage component
    - Form with fields: name, email, phone, password, confirmPassword
    - Client-side validation (email format, password match, phone 10 digits)
    - Call POST /api/auth/register on submit
    - Store JWT token in localStorage on success
    - Redirect to medical profile page
    - Display error toast on failure
    - _Requirements: 1.1, 1.2_
  
  - [x] 11.3 Create LoginPage component
    - Form with fields: email, password
    - Call POST /api/auth/login on submit
    - Store JWT token in localStorage on success
    - Redirect to user dashboard
    - Display error toast on failure
    - _Requirements: 1.3, 1.4_
  
  - [x] 11.4 Set up Axios interceptor for JWT
    - Add Authorization header with JWT token to all requests
    - Handle 401 errors by redirecting to login
    - _Requirements: 1.3_

- [ ] 12. Implement frontend medical profile pages
  - [x] 12.1 Create MedicalProfileForm component
    - Blood type dropdown with 8 options
    - Dynamic array inputs for allergies (add/remove buttons)
    - Dynamic array inputs for medications (add/remove buttons)
    - Dynamic array inputs for conditions (add/remove buttons)
    - Emergency contacts section (2-5 contacts with name, phone, relationship)
    - Client-side validation (required fields, phone format)
    - Call POST /api/profile/create on submit
    - Display success toast and redirect to QR generation
    - Display error toast on failure
    - _Requirements: 2.1, 2.2, 2.4, 2.5_
  
  - [x] 12.2 Create ProfileUpdatePage component
    - Reuse MedicalProfileForm component
    - Pre-populate form with existing profile data
    - Call PATCH /api/profile/update on submit
    - _Requirements: 2.3_

- [x] 13. Implement frontend QR code generation
  - [x] 13.1 Create QRCodeDisplay component
    - Call POST /api/qr/generate on mount
    - Display loading spinner while generating
    - Show QR code image (400x400px, centered)
    - Download button (triggers browser download of PNG)
    - Print button (opens browser print dialog)
    - Regenerate button (calls API again)
    - Display error toast on failure
    - _Requirements: 3.1, 3.2, 3.3, 3.4_

- [ ] 14. Implement frontend emergency response pages
  - [x] 14.1 Create EmergencyInfoPage component
    - Extract token from URL params (/emergency/:token)
    - Call GET /api/qr/emergency/:token on mount
    - Display loading spinner while fetching
    - Show victim information (name, blood type, allergies, medications, conditions)
    - Show emergency contacts with clickable phone links (tel:)
    - Large red "🚨 EMERGENCY ALERT" button (60px height, high contrast)
    - Mobile-responsive layout (single column on small screens)
    - Display error message if token invalid
    - _Requirements: 4.2, 4.3, 4.4, 10.3_
  
  - [x] 14.2 Create EmergencyAlertTrigger component
    - Capture GPS location using browser Geolocation API
    - Show loading state during location capture and SMS sending
    - Call POST /api/alert/trigger with token and location
    - Display success confirmation with alert number
    - Show SMS delivery status (sent/failed counts)
    - Handle location permission denial (show error, suggest manual entry)
    - Handle SMS failure (show warning if some failed)
    - _Requirements: 5.1, 5.2, 5.3, 5.4_

- [x] 15. Checkpoint - Frontend user flows complete
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 16. Implement frontend authority dashboard
  - [x] 16.1 Create AuthorityLoginPage component
    - Separate login page for authorities
    - Form with email and password
    - Call POST /api/auth/authority/login
    - Store authority JWT in localStorage
    - Redirect to authority dashboard
    - _Requirements: 7.1, 7.2_
  
  - [x] 16.2 Create DashboardMap component
    - Load Google Maps JavaScript API
    - Initialize map centered on India
    - Call GET /api/dashboard/alerts on mount
    - Display red markers for active alerts
    - Display yellow markers for dispatched alerts
    - Auto-refresh alerts every 10 seconds
    - Click marker to open AlertDetailsPopup
    - _Requirements: 8.1, 8.4, 8.5_
  
  - [x] 16.3 Create AlertDetailsPopup component
    - Modal overlay with alert information
    - Display victim name, blood type, allergies, medications, conditions
    - Display emergency contacts
    - Display alert metadata (number, timestamp, location coordinates)
    - Status badge (active/dispatched/resolved)
    - "Dispatch Ambulance" button (calls PATCH /api/dashboard/alerts/:id/dispatch)
    - "Mark Resolved" button (calls PATCH /api/dashboard/alerts/:id/resolve)
    - Close button
    - _Requirements: 8.3, 9.1, 9.2_

- [ ] 17. Implement global error handling and UI polish
  - [x] 17.1 Set up React-Toastify for notifications
    - Install and configure react-toastify
    - Create toast utility functions (success, error, warning)
    - Display toasts for all API errors
    - Configure toast duration (5 seconds minimum)
    - _Requirements: 11.1, 11.4, 11.5_
  
  - [x] 17.2 Add loading states to all components
    - Skeleton screens for data fetching
    - Spinner overlays for form submissions
    - Disable buttons during loading
    - _Requirements: 11.2_
  
  - [x] 17.3 Implement form validation error display
    - Show field-specific error messages below inputs
    - Highlight invalid fields with red borders
    - Clear errors on input change
    - _Requirements: 11.3_
  
  - [x] 17.4 Apply TailwindCSS styling
    - Use color scheme: Primary Red #DC2626, Background #FFFFFF, Text #1F2937
    - Use Inter font from Google Fonts
    - Ensure all buttons are 60px tall with rounded corners and shadows
    - Ensure all touch targets are minimum 44px
    - Apply responsive design (single column on mobile, 2 columns on desktop)
    - _Requirements: 10.1, 10.2, 10.4_

- [ ] 18. Implement database validation and error handling
  - [x] 18.1 Write property test for profile validation
    - **Property 18: Profile Validation Before Storage**
    - **Validates: Requirements 12.2**
  
  - [x] 18.2 Write property test for automatic timestamps
    - **Property 19: Automatic Timestamp Generation**
    - **Validates: Requirements 12.3**
  
  - [x] 18.3 Add error handling to all database operations
    - Wrap all Mongoose operations in try-catch
    - Return 500 errors with generic messages (don't expose internals)
    - Log errors with timestamps and context
    - _Requirements: 12.5_
  
  - [x] 18.4 Write unit test for database failure handling
    - Mock database failure and verify error response
    - _Requirements: 12.5_

- [ ] 19. Deployment preparation
  - [x] 19.1 Configure environment variables
    - Create .env.example files for frontend and backend
    - Document all required variables (MongoDB URI, Twilio credentials, JWT secret, Google Maps API key)
    - Add validation for missing environment variables on startup
    - _Requirements: 13.5_
  
  - [x] 19.2 Set up MongoDB Atlas
    - Create free M0 cluster
    - Configure network access (allow all IPs for demo)
    - Create database user with read/write permissions
    - Get connection string
    - _Requirements: 12.1_
  
  - [x] 19.3 Deploy backend to Render
    - Create new Web Service on Render
    - Connect to GitHub repository
    - Configure environment variables
    - Set build command: `npm install`
    - Set start command: `npm start`
    - Deploy and verify HTTPS URL works
    - _Requirements: 13.2_
  
  - [x] 19.4 Deploy frontend to Vercel
    - Connect to GitHub repository
    - Configure environment variables (backend API URL)
    - Set build command: `npm run build`
    - Deploy and verify HTTPS URL works
    - _Requirements: 13.1_
  
  - [x] 19.5 Write unit test for missing environment variables
    - Test that app fails gracefully with clear error message
    - _Requirements: 13.5_

- [ ] 20. End-to-end testing and demo preparation
  - [x] 20.1 Manual testing checklist
    - Test registration flow on mobile device
    - Test medical profile creation
    - Test QR code generation and download
    - Test QR scanning with iPhone camera
    - Test QR scanning with Android camera
    - Test emergency alert trigger with real GPS
    - Verify SMS delivery to real phone number
    - Test authority login and dashboard
    - Test alert dispatch and resolve
    - Test on slow 3G network
    - Test error scenarios (invalid token, failed SMS, etc.)
    - _Requirements: All_
  
  - [x] 20.2 Create demo script and backup plan
    - Write 2-minute demo script
    - Print QR code stickers for demo
    - Prepare backup QR codes if network fails
    - Test demo flow multiple times
    - Prepare answers for judge questions
    - _Requirements: All_
  
  - [x] 20.3 Performance optimization
    - Minimize bundle sizes (code splitting)
    - Optimize images (compress QR codes)
    - Add caching headers for static assets
    - Test load time on 3G network (target < 3 seconds)
    - _Requirements: 10.5, 13.3_

- [x] 21. Final checkpoint - System complete and demo-ready
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation at key milestones
- Property tests validate universal correctness properties using fast-check library (100 iterations minimum)
- Unit tests validate specific examples, edge cases, and error conditions
- The implementation prioritizes the critical user path before authority features
- All external API calls (Twilio, Google Maps) should be mocked in tests
- Focus on mobile-first design throughout (90% of users will be on phones)
