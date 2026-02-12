# Requirements Document: EmergencyQR

## Introduction

EmergencyQR is a QR code-based emergency medical information system designed to save lives during road accidents in India. The system enables vehicle owners to create medical profiles linked to QR codes that can be scanned by any smartphone camera (no app required) to instantly access critical medical information and trigger emergency alerts to family members and authorities.

The system addresses the critical problem where 50% of India's 150,000 annual road accident fatalities occur before reaching the hospital due to lack of immediate access to medical information, delayed family contact, and slow ambulance dispatch.

## Glossary

- **System**: The EmergencyQR web application (frontend and backend)
- **User**: A vehicle owner who registers and creates a medical profile
- **Bystander**: Any person who scans a QR code at an accident scene
- **Authority**: Police or ambulance control room personnel
- **QR_Token**: A unique 32-character identifier linking a QR code to a medical profile
- **Emergency_Contact**: A person designated to receive SMS alerts during emergencies
- **Medical_Profile**: A collection of medical information including blood type, allergies, medications, and conditions
- **Emergency_Alert**: A triggered notification event with location data and victim information
- **Authority_Dashboard**: A web interface for authorities to monitor and manage active emergency alerts

## Requirements

### Requirement 1: User Registration and Authentication

**User Story:** As a vehicle owner, I want to create an account, so that I can store my medical information securely.

#### Acceptance Criteria

1. WHEN a user submits valid registration data (name, email, phone, password), THE System SHALL create a new user account and store credentials securely
2. WHEN a user attempts to register with an existing email, THE System SHALL reject the registration and return an error message
3. WHEN a user submits login credentials, THE System SHALL validate them against stored credentials and return a JWT token upon success
4. WHEN a user submits invalid login credentials, THE System SHALL reject the login and return an authentication error
5. THE System SHALL hash all passwords before storage using bcrypt or equivalent

### Requirement 2: Medical Profile Management

**User Story:** As a registered user, I want to create and update my medical profile, so that emergency responders can access my critical health information.

#### Acceptance Criteria

1. WHEN an authenticated user submits medical profile data, THE System SHALL store blood type, allergies, medications, and medical conditions
2. WHEN a user adds emergency contacts, THE System SHALL store at least 2 contacts with name, phone, and relationship
3. WHEN a user updates their medical profile, THE System SHALL replace existing data with new values
4. THE System SHALL validate blood type against valid options (A+, A-, B+, B-, O+, O-, AB+, AB-)
5. WHEN a user submits a medical profile, THE System SHALL require at least one emergency contact with a valid phone number

### Requirement 3: QR Code Generation

**User Story:** As a user with a complete medical profile, I want to generate a unique QR code, so that I can display it on my vehicle or helmet.

#### Acceptance Criteria

1. WHEN an authenticated user requests QR code generation, THE System SHALL create a unique 32-character QR_Token
2. WHEN a QR_Token is generated, THE System SHALL ensure it does not collide with existing tokens
3. WHEN a QR code is generated, THE System SHALL encode a URL containing the QR_Token
4. WHEN a QR code is created, THE System SHALL return a downloadable image (PNG format, 400x400px minimum)
5. THE System SHALL link each QR_Token to the user's Medical_Profile

### Requirement 4: Public Medical Information Access

**User Story:** As a bystander at an accident scene, I want to scan a QR code with my phone camera, so that I can immediately view the victim's medical information.

#### Acceptance Criteria

1. WHEN a Bystander scans a QR code, THE System SHALL open a web page without requiring app installation
2. WHEN a valid QR_Token is accessed, THE System SHALL display the associated Medical_Profile including blood type, allergies, medications, and conditions
3. WHEN a valid QR_Token is accessed, THE System SHALL display Emergency_Contact information (names and phone numbers)
4. WHEN an invalid QR_Token is accessed, THE System SHALL return an error message
5. THE System SHALL render the medical information page in a mobile-responsive format optimized for phones

### Requirement 5: Emergency Alert Triggering

**User Story:** As a bystander at an accident scene, I want to trigger an emergency alert, so that the victim's family and authorities are notified immediately.

#### Acceptance Criteria

1. WHEN a Bystander clicks the emergency alert button, THE System SHALL capture the device's GPS location (latitude and longitude)
2. WHEN an emergency alert is triggered, THE System SHALL create an Emergency_Alert record with a unique alert number, QR_Token, location, and timestamp
3. WHEN an Emergency_Alert is created, THE System SHALL send SMS messages to all Emergency_Contacts with victim name, location, and alert details
4. WHEN SMS messages are sent, THE System SHALL display a confirmation message to the Bystander
5. WHEN an emergency alert is triggered, THE System SHALL set the alert status to "active"

### Requirement 6: SMS Notification Delivery

**User Story:** As an emergency contact, I want to receive an SMS when my family member is in an accident, so that I can respond immediately.

#### Acceptance Criteria

1. WHEN an Emergency_Alert is triggered, THE System SHALL send SMS messages within 10 seconds
2. WHEN sending SMS messages, THE System SHALL include victim name, accident location (Google Maps link), and timestamp
3. WHEN SMS delivery fails for a contact, THE System SHALL log the failure and continue sending to remaining contacts
4. THE System SHALL use Twilio API for SMS delivery
5. WHEN all SMS messages are sent, THE System SHALL return delivery status to the triggering interface

### Requirement 7: Authority Authentication

**User Story:** As an authority (police/ambulance control room), I want to log in to a dashboard, so that I can monitor active emergency alerts.

#### Acceptance Criteria

1. WHEN an Authority submits valid credentials, THE System SHALL authenticate and return a JWT token with authority role
2. WHEN an Authority submits invalid credentials, THE System SHALL reject the login and return an error
3. THE System SHALL maintain separate authentication for Authority users and regular Users
4. WHEN an Authority token is issued, THE System SHALL include role information in the JWT payload
5. THE System SHALL validate Authority role before granting access to dashboard endpoints

### Requirement 8: Authority Dashboard - Live Alert Monitoring

**User Story:** As an authority, I want to view all active emergency alerts on a live map, so that I can coordinate emergency response.

#### Acceptance Criteria

1. WHEN an Authority accesses the dashboard, THE System SHALL display a Google Map with markers for all active Emergency_Alerts
2. WHEN a new Emergency_Alert is created, THE System SHALL update the dashboard map without requiring page refresh
3. WHEN an Authority clicks a map marker, THE System SHALL display victim Medical_Profile and Emergency_Contact information
4. WHEN displaying alerts, THE System SHALL show alert number, timestamp, location, and current status
5. THE System SHALL only display Emergency_Alerts with status "active" or "dispatched" on the map

### Requirement 9: Alert Status Management

**User Story:** As an authority, I want to update alert status, so that I can track emergency response progress.

#### Acceptance Criteria

1. WHEN an Authority clicks "Dispatch Ambulance", THE System SHALL update the alert status to "dispatched" and record dispatch timestamp
2. WHEN an Authority marks an alert as resolved, THE System SHALL update the status to "resolved" and record resolution timestamp
3. WHEN an alert status is updated, THE System SHALL remove it from the active alerts map if status is "resolved"
4. THE System SHALL prevent status changes from "resolved" back to "active" or "dispatched"
5. WHEN an alert status changes, THE System SHALL broadcast the update to all connected Authority_Dashboard clients

### Requirement 10: Mobile-First Responsive Design

**User Story:** As a user accessing the system on a mobile device, I want the interface to be optimized for touch interaction, so that I can use it effectively during emergencies.

#### Acceptance Criteria

1. WHEN the System renders any page, THE System SHALL use responsive design that adapts to screen sizes from 320px to 1920px width
2. WHEN displaying interactive elements, THE System SHALL ensure touch targets are at least 44px in height
3. WHEN rendering the QR scan result page, THE System SHALL display the emergency alert button at least 60px tall with high contrast
4. WHEN displaying forms, THE System SHALL use single-column layout on screens smaller than 768px
5. THE System SHALL load and render pages within 3 seconds on 3G mobile networks

### Requirement 11: Error Handling and User Feedback

**User Story:** As a user, I want clear feedback when operations succeed or fail, so that I understand the system state.

#### Acceptance Criteria

1. WHEN any API request fails, THE System SHALL display an error message in a toast notification
2. WHEN a long-running operation is in progress, THE System SHALL display a loading indicator
3. WHEN form validation fails, THE System SHALL display field-specific error messages
4. WHEN an emergency alert is successfully triggered, THE System SHALL display a success confirmation with alert number
5. THE System SHALL display error messages for a minimum of 5 seconds or until user dismisses them

### Requirement 12: Data Persistence and Integrity

**User Story:** As a system administrator, I want all data to be stored reliably, so that critical medical information is always available.

#### Acceptance Criteria

1. THE System SHALL store all user data in MongoDB Atlas with automatic backups
2. WHEN storing Medical_Profile data, THE System SHALL validate all required fields before persistence
3. WHEN creating database records, THE System SHALL generate timestamps automatically
4. THE System SHALL create database indexes on QR_Token and email fields for query performance
5. WHEN a database operation fails, THE System SHALL return an error and not leave partial data

### Requirement 13: Deployment and Availability

**User Story:** As a hackathon participant, I want the system deployed and accessible via public URLs, so that judges can test it.

#### Acceptance Criteria

1. THE System SHALL deploy the frontend to Vercel with a public HTTPS URL
2. THE System SHALL deploy the backend to Render with a public HTTPS URL
3. WHEN the System is accessed, THE System SHALL handle at least 100 concurrent users
4. THE System SHALL maintain 99% uptime during the demo period
5. WHEN environment variables are required, THE System SHALL fail gracefully with clear error messages if they are missing
