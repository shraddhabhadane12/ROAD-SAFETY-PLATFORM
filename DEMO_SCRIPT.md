# EmergencyQR - 2-Minute Demo Script

## Setup Before Demo (5 minutes before)
- [ ] Verify backend is running: https://[your-render-url].onrender.com/api/health
- [ ] Verify frontend is running: https://[your-vercel-url].vercel.app
- [ ] Have 2 phones ready: Phone A (demo device), Phone B (emergency contact)
- [ ] Print QR code stickers ready (3 backup copies)
- [ ] Test QR code scans with both iPhone and Android cameras
- [ ] Verify SMS delivery to Phone B
- [ ] Have authority dashboard open in browser tab
- [ ] Clear browser cache/localStorage if reusing demo account

## Demo Flow (2 Minutes)

### Opening (15 seconds)
**"In India, 50% of road accident deaths happen before reaching the hospital. EmergencyQR solves this by providing instant medical information and emergency alerts through QR codes - no app installation required."**

### Part 1: User Registration & QR Generation (30 seconds)
**Action:** Show pre-registered account or quickly register
- Navigate to homepage
- Click "Get Started" → Register/Login
- Show medical profile page (pre-filled)
- **Key Point:** "Users enter blood type, allergies, medications, and emergency contacts"
- Generate QR code
- **Key Point:** "This QR code can be printed and placed on vehicles or helmets"

### Part 2: Emergency Response (45 seconds)
**Action:** Scan QR code with Phone A camera
- Open Phone A camera app (native camera, no app needed)
- Scan printed QR code sticker
- **Key Point:** "Any bystander can scan with their phone camera - no app download"
- Show medical information page
- **Key Point:** "Critical medical info displayed instantly - blood type, allergies, medications"
- Click large red "🚨 EMERGENCY ALERT" button
- Allow GPS location access
- **Key Point:** "One tap sends SMS to all emergency contacts with location"
- Show success confirmation with alert number

### Part 3: SMS & Authority Dashboard (30 seconds)
**Action:** Show Phone B receiving SMS
- Display SMS on Phone B
- **Key Point:** "Family receives SMS within seconds with victim name and Google Maps link"
- Switch to authority dashboard on laptop
- **Key Point:** "Police and ambulance control rooms see all active alerts on live map"
- Click alert marker on map
- Show victim medical information
- Click "Dispatch Ambulance"
- **Key Point:** "Authorities can track and manage emergency response in real-time"

### Closing (5 seconds)
**"EmergencyQR: Instant medical information, instant family alerts, instant ambulance dispatch - all from a simple QR code scan."**

## Timing Breakdown
- Opening: 15s
- Registration/QR: 30s
- Emergency Response: 45s
- SMS/Dashboard: 30s
- Closing: 5s
- **Buffer: 15s for transitions**
- **Total: 2:00**

## Demo Tips
1. **Speak while acting** - Don't wait for pages to load silently
2. **Use pre-loaded data** - Have account registered and profile created beforehand
3. **Have backup QR codes** - Print 3 copies in case one gets damaged
4. **Test network beforehand** - Ensure venue WiFi/4G works
5. **Keep phones charged** - 100% battery on both devices
6. **Practice transitions** - Smooth switching between phone and laptop
7. **Emphasize "no app"** - This is the key differentiator
8. **Show real SMS** - Judges love seeing actual SMS delivery

## Backup Plans

### Backup Plan A: Network Failure
**If venue network is down:**
1. Use mobile hotspot from Phone B
2. Pre-load all pages before demo starts
3. Use cached QR code images
4. Show pre-recorded video of SMS delivery
5. Explain: "In production, this would send SMS via Twilio"

### Backup Plan B: SMS Delivery Failure
**If Twilio fails or SMS doesn't arrive:**
1. Show SMS delivery confirmation on screen
2. Show Twilio dashboard logs (pre-captured screenshot)
3. Explain: "SMS sent successfully - delivery depends on carrier"
4. Have backup screenshot of received SMS on Phone B

### Backup Plan C: GPS Location Failure
**If geolocation doesn't work:**
1. Browser will show permission dialog - grant it
2. If still fails, explain: "Manual location entry available as fallback"
3. Show alert created with approximate location
4. Emphasize: "System works even without precise GPS"

### Backup Plan D: QR Code Won't Scan
**If camera can't read QR code:**
1. Have 3 printed copies at different sizes (small, medium, large)
2. Adjust lighting - move to brighter area
3. Use backup QR code on laptop screen (display QR image)
4. Manually type URL: https://[frontend-url]/emergency/[token]
5. Explain: "QR codes work in 99% of cases - this is just demo lighting"

### Backup Plan E: Complete System Failure
**If everything breaks:**
1. Show pre-recorded demo video (2 minutes)
2. Walk through screenshots of each step
3. Show GitHub repository with code
4. Explain architecture and tech stack
5. Offer to answer technical questions

## Pre-Demo Checklist (30 minutes before)

### Technical Checks
- [ ] Backend health check returns 200 OK
- [ ] Frontend loads without errors
- [ ] MongoDB Atlas connection working
- [ ] Twilio account has credits ($5+ balance)
- [ ] Google Maps API key working
- [ ] All environment variables set correctly

### Device Checks
- [ ] Phone A: 100% battery, camera working, good network signal
- [ ] Phone B: 100% battery, SMS receiving, notifications on
- [ ] Laptop: 100% battery, browser tabs ready, screen brightness high

### Content Checks
- [ ] Demo account registered (email: demo@emergencyqr.com)
- [ ] Medical profile created with realistic data
- [ ] QR code generated and printed (3 copies)
- [ ] Authority account ready (email: authority@emergencyqr.com)
- [ ] Dashboard showing clean state (no old alerts)

### Physical Setup
- [ ] QR code stickers printed on glossy paper (better scanning)
- [ ] Backup QR codes in folder
- [ ] Phone stand/holder for stable scanning
- [ ] Laptop positioned for easy screen sharing
- [ ] HDMI/screen sharing cable ready if needed

## Post-Demo Actions
- [ ] Thank judges for their time
- [ ] Offer to answer questions
- [ ] Share GitHub repository link
- [ ] Share live demo URLs
- [ ] Collect judge feedback
- [ ] Reset demo data for next presentation (if multiple rounds)

## Emergency Contacts for Demo
Use these realistic but fake contacts:
- **Contact 1:** Priya Sharma (Wife) - +91 98765 43210
- **Contact 2:** Dr. Rajesh Kumar (Brother) - +91 98765 43211

**Note:** Replace with real phone numbers that can receive SMS during demo.
