# 🧪 Test Track - Road Safety Platform

## Prerequisites
- All services running (Frontend: 5173, Backend: 5000, ML: 5001)
- MongoDB connected
- Browser with location permissions enabled

---

## 🎯 Test Track 1: User Registration & QR Generation

### Steps:
1. Open http://localhost:5173
2. Click "Register" or "Get Started"
3. Fill registration form:
   - Name: Test User
   - Email: test@example.com
   - Password: Test@123
   - Phone: +919876543210
4. Complete medical profile:
   - Blood Type: O+
   - Allergies: Penicillin
   - Medical Conditions: Diabetes
   - Emergency Contact: +919876543211
5. Generate QR Code
6. Download QR Code PDF

### Expected Results:
✅ Account created successfully
✅ Medical profile saved
✅ QR code generated and displayed
✅ PDF downloaded with QR code

---

## 🎯 Test Track 2: Emergency Alert Flow

### Steps:
1. Scan the QR code or visit emergency URL
2. View medical information (should display without login)
3. Click "Trigger Emergency Alert"
4. Allow location access
5. Upload accident photo
6. Add description: "Car accident on highway"
7. Submit emergency report

### Expected Results:
✅ Medical info displayed correctly
✅ Location captured
✅ Photo uploaded
✅ Emergency alert sent
✅ SMS notification sent (if Twilio configured)
✅ Real-time alert appears on dashboard

---

## 🎯 Test Track 3: AI Severity Detection

### Steps:
1. Upload accident image in emergency report
2. Wait for ML analysis
3. Check severity prediction

### Expected Results:
✅ Image analyzed by ML service
✅ Severity level returned (minor/moderate/severe)
✅ Confidence score displayed
✅ Appropriate response suggested

---

## 🎯 Test Track 4: Authority Dashboard

### Steps:
1. Login as authority:
   - Email: authority@resq.com
   - Password: authority123
2. View dashboard with all alerts
3. Check real-time map with incident markers
4. View heatmap of incidents
5. Click on an incident marker
6. View incident details
7. Update incident status to "Responded"
8. Add response notes

### Expected Results:
✅ Dashboard loads with all incidents
✅ Map displays correctly with markers
✅ Heatmap shows incident density
✅ Incident details popup works
✅ Status update saves successfully
✅ Real-time updates work

---

## 🎯 Test Track 5: Real-Time Features

### Steps:
1. Open dashboard in one browser tab
2. Open emergency page in another tab
3. Submit emergency alert from second tab
4. Watch first tab (dashboard) for real-time update

### Expected Results:
✅ New alert appears on dashboard instantly
✅ Map marker added in real-time
✅ Notification sound/visual alert
✅ No page refresh needed

---

## 🎯 Test Track 6: Multi-Language Support

### Steps:
1. Open homepage
2. Click language selector
3. Switch to Hindi
4. Navigate through pages
5. Switch to Marathi
6. Check all text translations

### Expected Results:
✅ Language changes instantly
✅ All UI text translated
✅ Forms work in selected language
✅ Language preference saved

---

## 🎯 Test Track 7: Voice Recording

### Steps:
1. Go to emergency report page
2. Click "Record Voice Message"
3. Allow microphone access
4. Record incident description
5. Play back recording
6. Submit with report

### Expected Results:
✅ Microphone access granted
✅ Recording captured
✅ Playback works
✅ Audio attached to report

---

## 🎯 Test Track 8: First Aid Manual

### Steps:
1. Navigate to First Aid section
2. Browse different emergency scenarios
3. Click on "CPR Instructions"
4. View step-by-step guide
5. Watch embedded videos (if any)
6. Test search functionality

### Expected Results:
✅ Manual loads correctly
✅ Instructions clear and accessible
✅ Images/videos display
✅ Search returns relevant results

---

## 🎯 Test Track 9: Mobile Responsiveness

### Steps:
1. Open site on mobile device or use browser dev tools
2. Test all features on mobile view:
   - Registration
   - QR scanning
   - Emergency alert
   - Photo capture
   - Location access
   - Dashboard

### Expected Results:
✅ Layout adapts to mobile screen
✅ Touch interactions work
✅ Camera access works
✅ GPS location works
✅ All features functional

---

## 🎯 Test Track 10: Security & Authentication

### Steps:
1. Try accessing dashboard without login
2. Try accessing another user's QR page
3. Test JWT token expiration
4. Test password requirements
5. Test SQL injection in forms
6. Test XSS in text inputs

### Expected Results:
✅ Unauthorized access blocked
✅ Redirected to login
✅ Token refresh works
✅ Strong password enforced
✅ SQL injection prevented
✅ XSS sanitized

---

## 🎯 Test Track 11: Error Handling

### Steps:
1. Submit form with invalid data
2. Upload oversized image
3. Try with no internet connection
4. Submit with missing required fields
5. Test with ML service down
6. Test with backend down

### Expected Results:
✅ Validation errors displayed
✅ File size limit enforced
✅ Offline message shown
✅ Required field warnings
✅ Graceful ML fallback
✅ Connection error handled

---

## 🎯 Test Track 12: Performance Testing

### Steps:
1. Upload large accident image (5MB+)
2. Submit 10 emergency alerts rapidly
3. Load dashboard with 100+ incidents
4. Test map with many markers
5. Check page load times
6. Monitor network requests

### Expected Results:
✅ Image compression works
✅ Rate limiting applied
✅ Dashboard pagination works
✅ Map clustering active
✅ Load time < 3 seconds
✅ No memory leaks

---

## 🐛 Common Issues & Solutions

### Issue: MongoDB not connected
**Solution**: Start MongoDB service or use Atlas connection string

### Issue: ML service not responding
**Solution**: Check Python dependencies, restart ML service

### Issue: SMS not sending
**Solution**: Configure Twilio credentials in backend/.env

### Issue: Location not working
**Solution**: Enable location permissions in browser, use HTTPS

### Issue: QR code not scanning
**Solution**: Ensure good lighting, use QR scanner app

### Issue: Real-time updates not working
**Solution**: Check Socket.io connection, verify CORS settings

---

## 📊 Test Checklist

- [ ] User registration works
- [ ] QR code generation works
- [ ] Emergency alert submission works
- [ ] ML severity detection works
- [ ] Authority dashboard loads
- [ ] Real-time updates work
- [ ] SMS notifications sent
- [ ] Map displays correctly
- [ ] Multi-language works
- [ ] Voice recording works
- [ ] First aid manual accessible
- [ ] Mobile responsive
- [ ] Authentication secure
- [ ] Error handling proper
- [ ] Performance acceptable

---

## 🎓 Test Data

### Test Users:
```
Regular User:
- Email: test@example.com
- Password: Test@123

Authority:
- Email: authority@resq.com
- Password: authority123
```

### Test Locations:
```
Mumbai: 19.0760, 72.8777
Delhi: 28.7041, 77.1025
Bangalore: 12.9716, 77.5946
```

### Test Images:
Use sample accident images from `aissms` folder or search online for test images.

---

## 📝 Bug Report Template

```
**Bug Title**: [Brief description]
**Severity**: Critical / High / Medium / Low
**Steps to Reproduce**:
1. 
2. 
3. 

**Expected Result**: 
**Actual Result**: 
**Screenshots**: 
**Browser/Device**: 
**Console Errors**: 
```

---

**Happy Testing! 🚀**
