# Design Document: Emergency Photo Capture Verification

## Overview

The Emergency Photo Capture Verification feature adds a mandatory photo verification step to the emergency alert workflow. After scanning an emergency QR code, users must capture a live photograph of the accident scene using their device camera. The system validates that the photo is freshly captured (not from gallery), automatically attaches GPS coordinates and timestamp metadata, and includes this information in the incident report sent to emergency authorities and contacts.

This design ensures genuine emergency reports while providing responders with visual context to assess severity and prioritize response. The feature integrates with the existing emergency QR code scanning flow and leverages device camera APIs for live capture validation.

## Architecture

### High-Level Flow

```
User Scans QR Code → Photo Capture Prompt → Camera API Invocation → 
Live Photo Validation → Metadata Collection (GPS, Timestamp) → 
Report Generation → Secure Transmission to Authorities & Contacts
```

### Component Architecture

The system follows a layered architecture:

1. **Presentation Layer** (Frontend)
   - Photo capture UI component
   - Camera permission handling
   - User feedback and error display

2. **Validation Layer** (Frontend + Backend)
   - Live photo validation (frontend: source verification)
   - Metadata validation (backend: completeness checks)
   - Image format and size validation

3. **Data Collection Layer** (Frontend)
   - Device Camera API integration
   - GPS coordinate retrieval
   - Timestamp generation

4. **Business Logic Layer** (Backend)
   - Report generation
   - Data encryption
   - Transmission orchestration

5. **Integration Layer** (Backend)
   - Emergency authorities notification
   - Emergency contacts notification
   - Secure storage

### Technology Stack Considerations

- **Frontend**: React (existing stack) with device camera API access
- **Camera Access**: Browser MediaDevices API (getUserMedia) or native mobile camera APIs
- **Image Handling**: Base64 encoding for transmission, with size optimization
- **GPS Access**: Browser Geolocation API or native location services
- **Backend**: Node.js/Express (existing stack)
- **Storage**: MongoDB for report persistence, with GridFS for image storage if needed
- **Security**: HTTPS for transmission, encryption at rest

## Components and Interfaces

### 1. PhotoCaptureComponent (Frontend)

**Responsibilities:**
- Display camera viewfinder
- Capture photo using device camera
- Validate photo source (ensure not from gallery)
- Collect GPS coordinates
- Collect timestamp
- Handle camera permissions

**Interface:**
```typescript
interface PhotoCaptureComponent {
  // Initiates camera access and displays viewfinder
  initializeCamera(): Promise<void>
  
  // Captures photo and returns image data with metadata
  capturePhoto(): Promise<CapturedPhoto>
  
  // Validates that photo is from live camera, not gallery
  validateLiveCapture(photo: CapturedPhoto): boolean
  
  // Requests and retrieves GPS coordinates
  getGPSCoordinates(): Promise<GPSCoordinates>
  
  // Handles camera permission requests
  requestCameraPermission(): Promise<boolean>
  
  // Handles location permission requests
  requestLocationPermission(): Promise<boolean>
}

interface CapturedPhoto {
  imageData: string // Base64 encoded image
  captureTimestamp: number // Unix timestamp
  captureDate: string // ISO 8601 date string
  source: 'camera' | 'gallery' // Source validation
  format: string // e.g., 'image/jpeg'
  size: number // bytes
}

interface GPSCoordinates {
  latitude: number
  longitude: number
  accuracy: number // meters
  timestamp: number
}
```

### 2. PhotoValidationService (Frontend + Backend)

**Responsibilities:**
- Verify photo is from live camera
- Validate metadata completeness
- Check image format and size constraints
- Ensure GPS coordinates are valid

**Interface:**
```typescript
interface PhotoValidationService {
  // Validates photo source is camera, not gallery
  validatePhotoSource(photo: CapturedPhoto): ValidationResult
  
  // Validates all required metadata is present
  validateMetadata(photo: CapturedPhoto, gps: GPSCoordinates): ValidationResult
  
  // Validates image format and size
  validateImageConstraints(photo: CapturedPhoto): ValidationResult
  
  // Validates GPS coordinates are reasonable
  validateGPSCoordinates(gps: GPSCoordinates): ValidationResult
}

interface ValidationResult {
  isValid: boolean
  errors: string[]
}
```

### 3. IncidentReportService (Backend)

**Responsibilities:**
- Generate incident report with photo and metadata
- Attach vehicle emergency profile
- Encrypt sensitive data
- Coordinate transmission to authorities and contacts

**Interface:**
```typescript
interface IncidentReportService {
  // Creates incident report with all required data
  createReport(reportData: ReportData): Promise<IncidentReport>
  
  // Attaches vehicle emergency profile to report
  attachVehicleProfile(report: IncidentReport, userId: string): Promise<IncidentReport>
  
  // Encrypts sensitive report data
  encryptReportData(report: IncidentReport): Promise<EncryptedReport>
  
  // Sends report to authorities and contacts
  distributeReport(report: IncidentReport): Promise<DistributionResult>
}

interface ReportData {
  userId: string
  photo: CapturedPhoto
  gps: GPSCoordinates
  qrCodeId: string
}

interface IncidentReport {
  id: string
  userId: string
  photo: CapturedPhoto
  gps: GPSCoordinates
  vehicleProfile: VehicleProfile
  createdAt: Date
  status: 'pending' | 'sent' | 'failed'
}

interface DistributionResult {
  authoritiesNotified: boolean
  contactsNotified: string[] // IDs of successfully notified contacts
  failures: string[] // Error messages for failed notifications
}
```

### 4. NotificationService (Backend)

**Responsibilities:**
- Send reports to emergency authorities
- Send reports to emergency contacts
- Handle transmission failures and retries
- Track notification status

**Interface:**
```typescript
interface NotificationService {
  // Sends report to emergency authorities
  notifyAuthorities(report: IncidentReport): Promise<boolean>
  
  // Sends report to emergency contacts
  notifyContacts(report: IncidentReport, contacts: EmergencyContact[]): Promise<NotificationResult[]>
  
  // Retries failed notifications
  retryFailedNotification(reportId: string, recipient: string): Promise<boolean>
  
  // Gets notification status for a report
  getNotificationStatus(reportId: string): Promise<NotificationStatus>
}

interface NotificationResult {
  contactId: string
  success: boolean
  error?: string
}

interface NotificationStatus {
  reportId: string
  authoritiesNotified: boolean
  contactsNotified: number
  totalContacts: number
  lastAttempt: Date
}
```

## Data Models

### CapturedPhoto Model

```typescript
{
  imageData: string // Base64 encoded image
  captureTimestamp: number // Unix timestamp in milliseconds
  captureDate: string // ISO 8601 format: "2024-01-15T14:30:00.000Z"
  source: 'camera' | 'gallery'
  format: string // MIME type: 'image/jpeg', 'image/png'
  size: number // File size in bytes
  metadata: {
    gps: GPSCoordinates
    deviceInfo?: string // Optional device identifier
  }
}
```

### GPSCoordinates Model

```typescript
{
  latitude: number // -90 to 90
  longitude: number // -180 to 180
  accuracy: number // Accuracy in meters
  timestamp: number // Unix timestamp when coordinates were captured
}
```

### IncidentReport Model (MongoDB Schema)

```typescript
{
  _id: ObjectId
  userId: ObjectId // Reference to User
  qrCodeId: string // The scanned QR code identifier
  photo: {
    imageData: string // Base64 or GridFS reference
    captureTimestamp: Date
    format: string
    size: number
  }
  location: {
    type: 'Point' // GeoJSON type for MongoDB geospatial queries
    coordinates: [number, number] // [longitude, latitude]
    accuracy: number
  }
  vehicleProfile: ObjectId // Reference to VehicleProfile
  status: 'pending' | 'sent' | 'failed' | 'retry'
  notifications: {
    authorities: {
      sent: boolean
      sentAt?: Date
      error?: string
    }
    contacts: [{
      contactId: ObjectId
      sent: boolean
      sentAt?: Date
      error?: string
    }]
  }
  createdAt: Date
  updatedAt: Date
}
```

### API Endpoints

**POST /api/emergency/photo-report**
- Creates incident report with photo and metadata
- Request body: `{ qrCodeId, photo: CapturedPhoto, gps: GPSCoordinates }`
- Response: `{ reportId, status, message }`

**GET /api/emergency/report/:reportId/status**
- Gets notification status for a report
- Response: `NotificationStatus`

**POST /api/emergency/report/:reportId/retry**
- Retries failed notifications
- Response: `{ success, retriedRecipients }`


## Correctness Properties

A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.

### Property 1: Gallery Image Rejection

*For any* image marked with source 'gallery', the system should reject the image, prevent report creation, log the attempt, and display an error message to the user.

**Validates: Requirements 1.3, 1.5, 5.2, 5.5**

### Property 2: Fresh Capture Enables Report Creation

*For any* valid fresh capture (source = 'camera') with complete metadata, the report creation functionality should be enabled.

**Validates: Requirements 1.4**

### Property 3: Complete Metadata Attachment

*For any* live photo captured, the system should automatically attach GPS coordinates, timestamp (Unix milliseconds), and date (ISO 8601 format), and all three metadata fields should be present in the resulting incident report.

**Validates: Requirements 2.1, 2.2, 2.3, 2.4, 3.1**

### Property 4: Missing GPS Prevents Report Creation

*For any* photo capture attempt where GPS coordinates are unavailable or cannot be retrieved, the system should prevent report creation and notify the user with an error message.

**Validates: Requirements 2.5**

### Property 5: Vehicle Profile Attachment

*For any* incident report created, the system should include a reference to the user's vehicle emergency profile.

**Validates: Requirements 3.2**

### Property 6: Report Transmission to Authorities

*For any* finalized incident report, the system should securely transmit the report to emergency authorities and record the transmission status.

**Validates: Requirements 3.3**

### Property 7: Report Transmission to All Contacts

*For any* finalized incident report, the system should securely transmit the report to all registered emergency contacts and record the transmission status for each contact.

**Validates: Requirements 3.4**

### Property 8: Transmission Retry on Failure

*For any* incident report where transmission to authorities or contacts fails, the system should attempt to retry the transmission and update the user with the current status.

**Validates: Requirements 3.5**

### Property 9: Privacy Data Minimization

*For any* incident report, the collected data should contain only the scene photo, GPS coordinates, timestamp, date, and vehicle profile reference, with no additional personal data unrelated to the emergency.

**Validates: Requirements 4.1, 4.2**

### Property 10: Access Control Enforcement

*For any* unauthorized user (not emergency authorities or designated emergency contacts), access to incident report data should be denied.

**Validates: Requirements 4.4**

### Property 11: Live Photo Required for Report

*For any* report creation attempt, the system should require a validated live photo (source = 'camera') and reject any attempt without one.

**Validates: Requirements 5.1, 5.4**

### Property 12: Success Confirmation Display

*For any* incident report that is successfully transmitted, the system should display a confirmation message to the user.

**Validates: Requirements 6.6**

## Error Handling

### Camera Access Errors

**Scenario**: User denies camera permission or camera is unavailable
- **Handling**: Display clear error message explaining camera access is required
- **User Action**: Prompt to grant permission or check device settings
- **Fallback**: Cannot proceed without camera access (no alternative flow)

### Location Access Errors

**Scenario**: User denies location permission or GPS is unavailable
- **Handling**: Display error message explaining location is required for emergency response
- **User Action**: Prompt to grant permission or enable location services
- **Fallback**: Cannot create report without GPS coordinates (Requirement 2.5)

### Gallery Image Detection

**Scenario**: User attempts to select image from gallery instead of capturing live
- **Handling**: Reject image, log attempt, display error message
- **User Action**: Must use camera to capture fresh photo
- **Logging**: Record gallery image attempts for fraud detection

### Network Transmission Errors

**Scenario**: Report transmission fails due to network issues
- **Handling**: 
  - Store report locally with 'pending' status
  - Attempt automatic retry with exponential backoff
  - Display status to user ("Sending...", "Retrying...", "Failed - will retry")
- **User Action**: User can manually trigger retry or wait for automatic retry
- **Persistence**: Report persists until successfully transmitted

### Image Size/Format Errors

**Scenario**: Captured image exceeds size limits or unsupported format
- **Handling**: 
  - Automatically compress image if too large (maintain quality threshold)
  - Convert to supported format (JPEG) if needed
  - Display error if compression/conversion fails
- **User Action**: Recapture photo if automatic handling fails
- **Limits**: Max 10MB per image, support JPEG/PNG formats

### Partial Transmission Failures

**Scenario**: Report sent to authorities but failed to some contacts
- **Handling**:
  - Mark authorities notification as successful
  - Mark failed contacts individually
  - Retry only failed contacts
  - Display partial success status to user
- **User Action**: User informed which contacts were notified
- **Retry Logic**: Independent retry for each failed recipient

### Validation Errors

**Scenario**: Photo or metadata fails validation checks
- **Handling**: Display specific validation error (e.g., "Invalid GPS coordinates", "Photo source cannot be verified")
- **User Action**: Recapture photo or check device settings
- **Logging**: Log validation failures for debugging

## Testing Strategy

### Dual Testing Approach

This feature requires both unit testing and property-based testing for comprehensive coverage:

- **Unit tests**: Verify specific examples, edge cases, error conditions, and integration points
- **Property tests**: Verify universal properties across all inputs through randomization

Unit tests focus on concrete scenarios (e.g., specific error messages, UI state transitions), while property tests validate that correctness properties hold across a wide range of generated inputs (e.g., any gallery image is rejected, any valid photo gets metadata attached).

### Property-Based Testing Configuration

**Library Selection**: 
- **Frontend (JavaScript/React)**: Use `fast-check` library for property-based testing
- **Backend (Node.js)**: Use `fast-check` library for property-based testing

**Test Configuration**:
- Minimum 100 iterations per property test (due to randomization)
- Each property test must reference its design document property
- Tag format: `// Feature: emergency-photo-capture, Property {number}: {property_text}`

**Property Test Implementation**:
- Each correctness property (Properties 1-12) must be implemented as a SINGLE property-based test
- Tests should generate random valid and invalid inputs to verify properties hold universally
- Example generators needed:
  - Random CapturedPhoto objects with varying sources ('camera' vs 'gallery')
  - Random GPS coordinates (valid and invalid ranges)
  - Random timestamps and dates
  - Random user IDs and contact lists

### Unit Testing Focus Areas

**Component Testing**:
- PhotoCaptureComponent: Camera initialization, permission handling, UI state transitions
- PhotoValidationService: Specific validation error messages, edge cases (empty coordinates, invalid timestamps)
- IncidentReportService: Report generation with specific data, encryption verification
- NotificationService: Specific notification scenarios, retry logic with mock failures

**Integration Testing**:
- End-to-end flow: QR scan → photo capture → validation → report creation → transmission
- Camera API integration: Verify correct API calls and responses
- GPS API integration: Verify coordinate retrieval and error handling
- Backend API endpoints: Request/response validation

**Edge Cases**:
- Empty or null GPS coordinates
- Extremely large image files
- Network timeout scenarios
- Concurrent report submissions
- Missing vehicle profile data

### Test Coverage Goals

- **Unit test coverage**: 80%+ for business logic and validation code
- **Property test coverage**: All 12 correctness properties implemented
- **Integration test coverage**: All critical user flows (happy path + error paths)
- **E2E test coverage**: Complete QR scan to report transmission flow

### Testing Tools

- **Unit Testing**: Jest (frontend), Mocha/Chai (backend)
- **Property Testing**: fast-check (both frontend and backend)
- **Integration Testing**: React Testing Library (frontend), Supertest (backend)
- **E2E Testing**: Cypress or Playwright (optional, for full flow validation)
- **Mocking**: jest.mock for camera/GPS APIs, sinon for backend services
