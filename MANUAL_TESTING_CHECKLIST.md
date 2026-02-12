# EmergencyQR Manual Testing Checklist

## Overview
This checklist ensures all critical functionality of the EmergencyQR system is tested before demo/deployment. Complete each test scenario and mark with ✅ when passed or ❌ when failed with notes.

## Pre-Testing Setup

### Environment Verification
- [ ] Backend deployed and accessible at: `_________________`
- [ ] Frontend deployed and accessible at: `_________________`
- [ ] MongoDB Atlas connection working
- [ ] Twilio SMS credentials configured
- [ ] Google Maps API key configured
- [ ] Test phone number available for SMS: `_________________`

### Test Accounts
Create these accounts before testing:

**Regular User:**
- Email: `test.user@emergencyqr.com`
- Password: `TestPass123`
- Phone: `_________________`

**Authority User:**
- Email: `authority@emergencyqr.com`
- Password: `AuthPass123`
- Role: authority

---

## 1. User Registration Flow (Mobile Device)

### Test Device: _________________ (iPhone/Android)
### Network: _________________ (WiFi/4G/3G)

#### 1.1 Successful Registration
- [ ] Navigate to registration page
- [ ] Fill in all fields (name, email, phone, password)
- [ ] Submit form
- [ ] **Expected:** Success toast appears
- [ ] **Expected:** Redirected to medical profile page
- [ ] **Expected:** JWT token stored in localStorage
- [ ] **Notes:** _________________

#### 1.2 Duplicate Email Validation
- [ ] Attempt to register with existing email
- [ ] **Expected:** Error toast: "Email already registered"
- [ ] **Expected:** Form remains on registration page
- [ ] **Notes:** _________________

#### 1.3 Password Validation
- [ ] Try password with < 8 characters
- [ ] **Expected:** Validation error displayed
- [ ] **Notes:** _________________

#### 1.4 Phone Number Validation
- [ ] Try phone with non-10 digits
- [ ] **Expected:** Validation error displayed
- [ ] **Notes:** _________________

---

## 2. Medical Profile Creation

### Test Device: _________________ (iPhone/Android)

#### 2.1 Complete Profile Creation
- [ ] Select blood type from dropdown
- [ ] Add 2-3 allergies (e.g., "Penicillin", "Peanuts")
- [ ] Add 1-2 medications (e.g., "Aspirin 100mg")
- [ ] Add 1-2 conditions (e.g., "Diabetes Type 2")
- [ ] Add emergency contact 1 (name, phone, relationship)
- [ ] Add emergency contact 2
- [ ] Submit form
- [ ] **Expected:** Success toast appears
- [ ] **Expected:** Redirected to QR generation page
- [ ] **Notes:** _________________

#### 2.2 Required Fields Validation
- [ ] Try submitting without blood type
- [ ] **Expected:** Validation error
- [ ] Try submitting without emergency contacts
- [ ] **Expected:** Validation error
- [ ] **Notes:** _________________

#### 2.3 Blood Type Validation
- [ ] Verify dropdown shows all 8 options (A+, A-, B+, B-, O+, O-, AB+, AB-)
- [ ] **Notes:** _________________

---

## 3. QR Code Generation and Download

### Test Device: _________________ (iPhone/Android)

#### 3.1 QR Code Generation
- [ ] QR code displays automatically after profile creation
- [ ] **Expected:** 400x400px QR code image visible
- [ ] **Expected:** QR code is clear and scannable
- [ ] **Notes:** _________________

#### 3.2 Download Functionality
- [ ] Click "Download QR Code" button
- [ ] **Expected:** PNG file downloads to device
- [ ] **Expected:** Downloaded file is 400x400px
- [ ] **Expected:** File name includes token or timestamp
- [ ] **Notes:** _________________

#### 3.3 Print Functionality
- [ ] Click "Print QR Code" button
- [ ] **Expected:** Browser print dialog opens
- [ ] **Expected:** QR code visible in print preview
- [ ] **Notes:** _________________

#### 3.4 Regenerate Functionality
- [ ] Click "Regenerate QR Code" button
- [ ] **Expected:** New QR code generated
- [ ] **Expected:** New token different from previous
- [ ] **Notes:** _________________

---

## 4. QR Scanning with iPhone Camera

### Test Device: iPhone _________________ (model)
### iOS Version: _________________

#### 4.1 Native Camera Scan
- [ ] Open iPhone Camera app
- [ ] Point at QR code (printed or on screen)
- [ ] **Expected:** Notification banner appears with URL
- [ ] Tap notification
- [ ] **Expected:** Safari opens emergency page
- [ ] **Expected:** No app installation required
- [ ] **Notes:** _________________

#### 4.2 Emergency Page Display (iPhone)
- [ ] Verify victim name displays correctly
- [ ] Verify blood type displays correctly
- [ ] Verify allergies list displays
- [ ] Verify medications list displays
- [ ] Verify conditions list displays
- [ ] Verify emergency contacts display with phone numbers
- [ ] Verify phone numbers are clickable (tel: links)
- [ ] **Expected:** Layout is mobile-responsive
- [ ] **Expected:** Text is readable without zooming
- [ ] **Notes:** _________________

#### 4.3 Emergency Alert Button (iPhone)
- [ ] Verify "🚨 EMERGENCY ALERT" button is visible
- [ ] **Expected:** Button is at least 60px tall
- [ ] **Expected:** Button has high contrast (red background)
- [ ] **Expected:** Button is easily tappable
- [ ] **Notes:** _________________

---

## 5. QR Scanning with Android Camera

### Test Device: Android _________________ (model)
### Android Version: _________________

#### 5.1 Native Camera Scan
- [ ] Open Android Camera app (or Google Lens)
- [ ] Point at QR code
- [ ] **Expected:** URL preview appears
- [ ] Tap to open
- [ ] **Expected:** Chrome opens emergency page
- [ ] **Expected:** No app installation required
- [ ] **Notes:** _________________

#### 5.2 Emergency Page Display (Android)
- [ ] Verify victim name displays correctly
- [ ] Verify blood type displays correctly
- [ ] Verify allergies list displays
- [ ] Verify medications list displays
- [ ] Verify conditions list displays
- [ ] Verify emergency contacts display
- [ ] Verify phone numbers are clickable
- [ ] **Expected:** Layout is mobile-responsive
- [ ] **Notes:** _________________

#### 5.3 Emergency Alert Button (Android)
- [ ] Verify "🚨 EMERGENCY ALERT" button is visible
- [ ] **Expected:** Button is properly sized and styled
- [ ] **Expected:** Button is easily tappable
- [ ] **Notes:** _________________

---

## 6. Emergency Alert Trigger with Real GPS

### Test Device: _________________ (iPhone/Android)
### Location: _________________ (address/coordinates)

#### 6.1 GPS Permission Request
- [ ] Click "🚨 EMERGENCY ALERT" button
- [ ] **Expected:** Browser requests location permission
- [ ] Grant permission
- [ ] **Notes:** _________________

#### 6.2 GPS Capture
- [ ] **Expected:** Loading indicator appears
- [ ] **Expected:** GPS coordinates captured
- [ ] Wait for alert to complete
- [ ] **Notes:** _________________

#### 6.3 Alert Confirmation
- [ ] **Expected:** Success message displays
- [ ] **Expected:** Alert number shown (e.g., "A001")
- [ ] **Expected:** SMS delivery status shown (sent/failed counts)
- [ ] Record alert number: `_________________`
- [ ] **Notes:** _________________

#### 6.4 GPS Denial Handling
- [ ] Deny location permission
- [ ] **Expected:** Error message explains why location is needed
- [ ] **Expected:** Option to retry or manual entry (if implemented)
- [ ] **Notes:** _________________

---

## 7. SMS Delivery Verification

### Test Phone: _________________ (number)

#### 7.1 SMS Receipt
- [ ] Check test phone for SMS
- [ ] **Expected:** SMS received within 10 seconds
- [ ] **Notes:** _________________

#### 7.2 SMS Content Verification
- [ ] Verify SMS contains victim name
- [ ] Verify SMS contains Google Maps link
- [ ] Verify SMS contains timestamp
- [ ] Verify SMS contains alert number
- [ ] Click Google Maps link
- [ ] **Expected:** Maps opens with correct location
- [ ] **Notes:** _________________

#### 7.3 Multiple Contacts
- [ ] Verify all emergency contacts received SMS
- [ ] Record delivery count: `_____ sent, _____ failed`
- [ ] **Notes:** _________________

---

## 8. Authority Login and Dashboard

### Test Device: _________________ (Desktop/Tablet)

#### 8.1 Authority Login
- [ ] Navigate to `/authority/login`
- [ ] Enter authority credentials
- [ ] Submit form
- [ ] **Expected:** Success toast appears
- [ ] **Expected:** Redirected to authority dashboard
- [ ] **Expected:** JWT token with authority role stored
- [ ] **Notes:** _________________

#### 8.2 Invalid Authority Login
- [ ] Try logging in with regular user credentials
- [ ] **Expected:** Error: "Invalid authority credentials"
- [ ] **Notes:** _________________

#### 8.3 Dashboard Map Display
- [ ] **Expected:** Google Map loads and displays
- [ ] **Expected:** Map centered on appropriate region
- [ ] **Expected:** Map controls (zoom, pan) work
- [ ] **Notes:** _________________

#### 8.4 Active Alert Markers
- [ ] **Expected:** Red markers appear for active alerts
- [ ] **Expected:** Yellow markers for dispatched alerts
- [ ] **Expected:** No markers for resolved alerts
- [ ] Count visible markers: `_________________`
- [ ] **Notes:** _________________

#### 8.5 Auto-Refresh
- [ ] Wait 10 seconds
- [ ] **Expected:** Dashboard refreshes automatically
- [ ] Trigger new alert from another device
- [ ] **Expected:** New marker appears within 10 seconds
- [ ] **Notes:** _________________

---

## 9. Alert Dispatch and Resolve

### Test Device: _________________ (Desktop/Tablet)

#### 9.1 Alert Details Popup
- [ ] Click on an active alert marker
- [ ] **Expected:** Modal popup opens
- [ ] Verify victim information displays
- [ ] Verify emergency contacts display
- [ ] Verify alert metadata (number, timestamp, coordinates)
- [ ] Verify status badge shows "active"
- [ ] **Notes:** _________________

#### 9.2 Dispatch Ambulance
- [ ] Click "Dispatch Ambulance" button
- [ ] **Expected:** Success toast appears
- [ ] **Expected:** Status updates to "dispatched"
- [ ] **Expected:** Marker color changes to yellow
- [ ] **Expected:** Dispatch timestamp recorded
- [ ] **Notes:** _________________

#### 9.3 Mark Resolved
- [ ] Click "Mark Resolved" button
- [ ] **Expected:** Success toast appears
- [ ] **Expected:** Status updates to "resolved"
- [ ] **Expected:** Marker disappears from map
- [ ] **Expected:** Resolution timestamp recorded
- [ ] **Notes:** _________________

#### 9.4 Invalid Status Transition
- [ ] Try to change resolved alert back to active (if UI allows)
- [ ] **Expected:** Operation prevented or error shown
- [ ] **Notes:** _________________

---

## 10. Slow 3G Network Testing

### Test Device: _________________ (iPhone/Android)
### Network Throttling: Enabled (3G speed)

#### 10.1 Page Load Performance
- [ ] Navigate to registration page
- [ ] **Expected:** Page loads within 3 seconds
- [ ] **Notes:** _________________

#### 10.2 QR Scan on 3G
- [ ] Scan QR code on 3G network
- [ ] **Expected:** Emergency page loads within 5 seconds
- [ ] **Expected:** Loading indicator shows during fetch
- [ ] **Notes:** _________________

#### 10.3 Emergency Alert on 3G
- [ ] Trigger emergency alert on 3G
- [ ] **Expected:** Alert completes within 15 seconds
- [ ] **Expected:** Loading state visible throughout
- [ ] **Expected:** SMS still delivered successfully
- [ ] **Notes:** _________________

#### 10.4 Dashboard on 3G
- [ ] Load authority dashboard on 3G
- [ ] **Expected:** Map loads (may be slower)
- [ ] **Expected:** Markers appear
- [ ] **Notes:** _________________

---

## 11. Error Scenarios

### 11.1 Invalid QR Token
- [ ] Manually navigate to `/emergency/INVALID_TOKEN_12345`
- [ ] **Expected:** Error message: "Invalid QR code"
- [ ] **Expected:** No medical information displayed
- [ ] **Notes:** _________________

#### 11.2 Network Failure During Registration
- [ ] Disable network mid-registration
- [ ] Submit form
- [ ] **Expected:** Error toast: "Network error"
- [ ] **Expected:** Form data preserved
- [ ] Re-enable network and retry
- [ ] **Expected:** Registration succeeds
- [ ] **Notes:** _________________

#### 11.3 SMS Delivery Failure
- [ ] Use invalid phone number in emergency contact
- [ ] Trigger alert
- [ ] **Expected:** Partial success message
- [ ] **Expected:** Shows "X sent, Y failed"
- [ ] **Expected:** Alert still created
- [ ] **Notes:** _________________

#### 11.4 Database Connection Failure
- [ ] (Requires backend access) Temporarily stop MongoDB
- [ ] Try to create profile
- [ ] **Expected:** Error toast: "Service temporarily unavailable"
- [ ] **Expected:** User-friendly error message (no stack trace)
- [ ] **Notes:** _________________

#### 11.5 Missing Environment Variables
- [ ] (Requires backend access) Remove Twilio credentials
- [ ] Restart backend
- [ ] **Expected:** Backend fails to start with clear error
- [ ] **Notes:** _________________

#### 11.6 Expired JWT Token
- [ ] Manually expire JWT in localStorage (or wait for expiration)
- [ ] Try to access protected route
- [ ] **Expected:** Redirected to login page
- [ ] **Expected:** Error toast: "Session expired"
- [ ] **Notes:** _________________

---

## 12. Cross-Browser Testing

### 12.1 Chrome (Desktop)
- [ ] Test registration flow
- [ ] Test QR generation
- [ ] Test authority dashboard
- [ ] **Notes:** _________________

### 12.2 Firefox (Desktop)
- [ ] Test registration flow
- [ ] Test QR generation
- [ ] Test authority dashboard
- [ ] **Notes:** _________________

### 12.3 Safari (Desktop)
- [ ] Test registration flow
- [ ] Test QR generation
- [ ] Test authority dashboard
- [ ] **Notes:** _________________

### 12.4 Mobile Safari (iOS)
- [ ] Test complete user flow
- [ ] Test QR scanning
- [ ] Test emergency alert
- [ ] **Notes:** _________________

### 12.5 Chrome Mobile (Android)
- [ ] Test complete user flow
- [ ] Test QR scanning
- [ ] Test emergency alert
- [ ] **Notes:** _________________

---

## 13. Accessibility Testing

### 13.1 Touch Target Sizes
- [ ] Verify all buttons are at least 44px tall
- [ ] Verify emergency alert button is at least 60px tall
- [ ] **Notes:** _________________

### 13.2 Color Contrast
- [ ] Verify text is readable on all backgrounds
- [ ] Verify emergency button has high contrast
- [ ] **Notes:** _________________

### 13.3 Font Sizes
- [ ] Verify text is readable without zooming
- [ ] Verify medical information is clearly visible
- [ ] **Notes:** _________________

---

## 14. Security Testing

### 14.1 Password Security
- [ ] Verify passwords are not visible in network requests
- [ ] Verify passwords are hashed in database
- [ ] **Notes:** _________________

### 14.2 JWT Token Security
- [ ] Verify JWT tokens are not exposed in URLs
- [ ] Verify expired tokens are rejected
- [ ] **Notes:** _________________

### 14.3 Authorization
- [ ] Try accessing dashboard endpoints without authority role
- [ ] **Expected:** 403 Forbidden error
- [ ] **Notes:** _________________

---

## Test Summary

### Overall Results
- **Total Tests:** _________________
- **Passed:** _________________
- **Failed:** _________________
- **Blocked:** _________________

### Critical Issues Found
1. _________________
2. _________________
3. _________________

### Minor Issues Found
1. _________________
2. _________________
3. _________________

### Recommendations
1. _________________
2. _________________
3. _________________

### Demo Readiness
- [ ] All critical paths working
- [ ] SMS delivery verified
- [ ] QR scanning works on both iOS and Android
- [ ] Authority dashboard functional
- [ ] Error handling graceful
- [ ] Performance acceptable on 3G

**System is READY / NOT READY for demo** (circle one)

---

## Sign-Off

**Tester Name:** _________________
**Date:** _________________
**Time:** _________________
**Signature:** _________________

