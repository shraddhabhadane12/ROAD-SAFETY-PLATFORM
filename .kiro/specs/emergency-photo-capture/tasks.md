# Implementation Plan: Emergency Photo Capture Verification

## Overview

This implementation plan breaks down the emergency photo capture verification feature into discrete coding tasks. The feature adds mandatory photo verification to the emergency alert workflow, requiring users to capture live photos with automatic GPS and timestamp metadata before creating incident reports.

The implementation follows an incremental approach: core data models → photo capture UI → validation logic → report generation → notification system → integration and testing.

## Tasks

- [x] 1. Set up data models and database schema
  - [x] 1.1 Create IncidentReport MongoDB schema with photo and location fields
    - Define schema with photo data (base64/GridFS reference), GeoJSON location, vehicle profile reference, notification status tracking
    - Add indexes for geospatial queries and userId lookups
    - _Requirements: 2.4, 3.1, 3.2_
  
  - [x] 1.2 Write property test for IncidentReport model
    - **Property 3: Complete Metadata Attachment**
    - **Property 5: Vehicle Profile Attachment**
    - **Validates: Requirements 2.1, 2.2, 2.3, 2.4, 3.1, 3.2**
  
  - [x] 1.3 Create validation schemas for photo and GPS data
    - Implement validation functions for CapturedPhoto structure (imageData, timestamp, source, format, size)
    - Implement validation functions for GPSCoordinates (latitude/longitude ranges, accuracy)
    - _Requirements: 1.5, 2.5_
  
  - [x] 1.4 Write property test for validation schemas
    - **Property 4: Missing GPS Prevents Report Creation**
    - **Validates: Requirements 2.5**

- [x] 2. Implement photo capture component (Frontend)
  - [x] 2.1 Create PhotoCaptureComponent with camera access
    - Build React component with camera viewfinder using MediaDevices.getUserMedia API
    - Implement camera permission request handling
    - Add UI for capture button and preview
    - _Requirements: 1.1, 1.2_
  
  - [x] 2.2 Implement live photo capture functionality
    - Add capturePhoto() method that captures image from video stream
    - Convert captured image to base64 format
    - Mark photo source as 'camera' (not 'gallery')
    - Attach capture timestamp and date
    - _Requirements: 1.2, 1.4, 2.2, 2.3_
  
  - [x] 2.3 Implement GPS coordinate collection
    - Use Geolocation API to retrieve current position
    - Handle location permission requests
    - Attach GPS coordinates to captured photo
    - _Requirements: 2.1_
  
  - [x] 2.4 Write property test for photo capture
    - **Property 2: Fresh Capture Enables Report Creation**
    - **Validates: Requirements 1.4**
  
  - [x] 2.5 Write unit tests for PhotoCaptureComponent
    - Test camera initialization and permission handling
    - Test UI state transitions (loading, ready, captured)
    - Test error scenarios (permission denied, camera unavailable)
    - _Requirements: 1.1, 1.2_

- [x] 3. Implement photo validation service
  - [x] 3.1 Create PhotoValidationService for source validation
    - Implement validatePhotoSource() to check source is 'camera' not 'gallery'
    - Implement validateMetadata() to ensure GPS, timestamp, date are present
    - Implement validateImageConstraints() for format and size checks
    - Implement validateGPSCoordinates() for coordinate range validation
    - _Requirements: 1.3, 1.5, 2.5_
  
  - [x] 3.2 Write property test for gallery image rejection
    - **Property 1: Gallery Image Rejection**
    - **Validates: Requirements 1.3, 1.5, 5.2, 5.5**
  
  - [x] 3.3 Write property test for live photo requirement
    - **Property 11: Live Photo Required for Report**
    - **Validates: Requirements 5.1, 5.4**
  
  - [x] 3.4 Write unit tests for validation edge cases
    - Test invalid GPS coordinates (out of range, null, undefined)
    - Test invalid timestamps (future dates, null)
    - Test invalid image formats and oversized images
    - _Requirements: 1.5, 2.5_

- [x] 4. Checkpoint - Ensure photo capture and validation work
  - Ensure all tests pass, ask the user if questions arise.

- [x] 5. Implement incident report service (Backend)
  - [x] 5.1 Create IncidentReportService for report generation
    - Implement createReport() to generate report from photo and GPS data
    - Implement attachVehicleProfile() to fetch and attach user's vehicle profile
    - Implement encryptReportData() for sensitive data encryption
    - Store report in MongoDB with 'pending' status
    - _Requirements: 3.1, 3.2_
  
  - [x] 5.2 Write property test for privacy data minimization
    - **Property 9: Privacy Data Minimization**
    - **Validates: Requirements 4.1, 4.2**
  
  - [x] 5.3 Create POST /api/emergency/photo-report endpoint
    - Accept photo, GPS, and qrCodeId in request body
    - Validate photo and GPS data using PhotoValidationService
    - Call IncidentReportService.createReport()
    - Return reportId and status
    - _Requirements: 1.5, 2.5, 3.1, 3.2_
  
  - [x] 5.4 Write unit tests for report generation
    - Test report creation with valid data
    - Test vehicle profile attachment
    - Test validation errors are properly returned
    - _Requirements: 3.1, 3.2_

- [x] 6. Implement notification service (Backend)
  - [x] 6.1 Create NotificationService for report distribution
    - Implement notifyAuthorities() to send report to emergency authorities
    - Implement notifyContacts() to send report to all emergency contacts
    - Implement retry logic with exponential backoff for failed notifications
    - Track notification status in IncidentReport model
    - _Requirements: 3.3, 3.4, 3.5_
  
  - [x] 6.2 Write property test for authority notification
    - **Property 6: Report Transmission to Authorities**
    - **Validates: Requirements 3.3**
  
  - [x] 6.3 Write property test for contact notification
    - **Property 7: Report Transmission to All Contacts**
    - **Validates: Requirements 3.4**
  
  - [x] 6.4 Write property test for transmission retry
    - **Property 8: Transmission Retry on Failure**
    - **Validates: Requirements 3.5**
  
  - [x] 6.5 Create GET /api/emergency/report/:reportId/status endpoint
    - Return notification status for authorities and contacts
    - Include timestamps and error messages
    - _Requirements: 3.5_
  
  - [x] 6.6 Create POST /api/emergency/report/:reportId/retry endpoint
    - Manually trigger retry for failed notifications
    - Return updated status
    - _Requirements: 3.5_
  
  - [x] 6.7 Write unit tests for notification service
    - Test successful notifications
    - Test partial failures (authorities succeed, some contacts fail)
    - Test retry logic with mocked failuresc
    - _Requirements: 3.3, 3.4, 3.5_

- [x] 7. Implement error handling and user feedback
  - [x] 7.1 Add error handling for camera access errors
    - Display error message when camera permission denied
    - Provide instructions to enable camera access
    - Prevent report creation without camera access
    - _Requirements: 1.1, 1.2_
  
  - [x] 7.2 Add error handling for GPS errors
    - Display error message when location permission denied or GPS unavailable
    - Provide instructions to enable location services
    - Prevent report creation without GPS coordinates
    - _Requirements: 2.5_
  
  - [x] 7.3 Add error handling for gallery image attempts
    - Detect and reject gallery images
    - Display error message explaining live photo requirement
    - Log gallery image attempts
    - _Requirements: 1.3, 5.5_
  
  - [x] 7.4 Add success confirmation UI
    - Display confirmation message when report is successfully sent
    - Show notification status (authorities notified, X contacts notified)
    - _Requirements: 6.6_
  
  - [x] 7.5 Write property test for success confirmation
    - **Property 12: Success Confirmation Display**
    - **Validates: Requirements 6.6**
  
  - [x] 7.6 Write unit tests for error handling
    - Test all error scenarios produce correct error messages
    - Test error logging for gallery image attempts
    - Test network error handling and retry UI
    - _Requirements: 1.3, 2.5, 3.5, 5.5_

- [x] 8. Implement access control and security
  - [x] 8.1 Add authentication middleware for report endpoints
    - Verify user is authenticated before accepting photo reports
    - Ensure only report owner can view report status
    - _Requirements: 4.4_
  
  - [x] 8.2 Implement access control for report data
    - Restrict report access to emergency authorities and designated contacts
    - Add authorization checks to report retrieval endpoints
    - _Requirements: 4.4_
  
  - [x] 8.3 Write property test for access control
    - **Property 10: Access Control Enforcement**
    - **Validates: Requirements 4.4**
  
  - [x] 8.4 Add HTTPS enforcement and data encryption
    - Ensure all photo report endpoints use HTTPS
    - Implement encryption for stored photo data
    - _Requirements: 4.3_
  
  - [x] 8.5 Write unit tests for security features
    - Test authentication middleware rejects unauthenticated requests
    - Test authorization checks prevent unauthorized access
    - Test encryption is applied to sensitive data
    - _Requirements: 4.3, 4.4_

- [x] 9. Checkpoint - Ensure all backend services work
  - Ensure all tests pass, ask the user if questions arise.

- [x] 10. Integrate photo capture into emergency QR flow
  - [x] 10.1 Update EmergencyPage to include photo capture step
    - Add PhotoCaptureComponent after QR code scan
    - Disable alert trigger button until photo is captured
    - Pass captured photo and GPS to alert creation
    - _Requirements: 1.1, 6.1_
  
  - [x] 10.2 Update alert creation to include photo report
    - Modify alert trigger API call to include photo and GPS data
    - Call POST /api/emergency/photo-report endpoint
    - Handle validation errors and display to user
    - _Requirements: 3.1, 3.2, 3.3, 3.4_
  
  - [x] 10.3 Add loading states and progress indicators
    - Show "Capturing photo..." during camera initialization
    - Show "Collecting location..." during GPS retrieval
    - Show "Sending report..." during transmission
    - Show "Retrying..." during retry attempts
    - _Requirements: 3.5, 6.6_
  
  - [x] 10.4 Write integration tests for complete flow
    - Test QR scan → photo capture → validation → report creation → notification
    - Test error flows (camera denied, GPS unavailable, network failure)
    - Test retry flow for failed transmissions
    - _Requirements: 1.1, 1.2, 1.3, 2.1, 2.2, 2.3, 3.3, 3.4, 3.5_

- [x] 11. Update authority dashboard to display photo reports
  - [x] 11.1 Modify alert display to include scene photos
    - Add photo thumbnail to alert cards on dashboard map
    - Add full-size photo view in AlertDetailsPopup
    - Display photo metadata (GPS, timestamp) alongside photo
    - _Requirements: 3.3_
  
  - [x] 11.2 Add photo download functionality for authorities
    - Allow authorities to download scene photos for records
    - Include metadata in downloaded file or separate report
    - _Requirements: 3.3_
  
  - [x] 11.3 Write unit tests for dashboard photo display
    - Test photo rendering in alert cards
    - Test photo popup display
    - Test photo download functionality
    - _Requirements: 3.3_

- [x] 12. Final checkpoint and end-to-end testing
  - [x] 12.1 Run all unit and property tests
    - Ensure all tests pass
    - Verify test coverage meets goals (80%+ for business logic)
    - _Requirements: All_
  
  - [x] 12.2 Perform manual end-to-end testing
    - Test complete flow: QR scan → photo capture → report sent → dashboard display
    - Test on different devices (mobile, desktop) and browsers
    - Test error scenarios manually (deny permissions, disable GPS, network offline)
    - _Requirements: All_
  
  - [x] 12.3 Verify security and privacy requirements
    - Confirm HTTPS is enforced
    - Confirm data encryption is working
    - Confirm access control prevents unauthorized access
    - Confirm only required data is collected
    - _Requirements: 4.1, 4.2, 4.3, 4.4_

## Notes

- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation at key milestones
- Property tests validate universal correctness properties using fast-check library (minimum 100 iterations)
- Unit tests validate specific examples, edge cases, and integration points
- The implementation uses JavaScript to match the existing codebase
- Photo storage may use base64 encoding initially, with option to migrate to GridFS for larger scale
