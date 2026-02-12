# Photo Feature Testing Guide

## Fixes Applied

### 1. Improved Photo Display Validation
**File**: `frontend/src/components/AlertDetailsPopup.jsx`
- Changed validation from strict length check to checking for valid data:image/ prefix
- Added detailed debug information when photo fails to display
- Shows actual photo size, data length, and format for troubleshooting

### 2. Enhanced Photo Capture Validation
**File**: `frontend/src/components/PhotoCapture.jsx`
- Added validation to ensure imageData starts with 'data:image/'
- Added validation to ensure base64 string is not empty
- Added minimum size check (1KB) to catch invalid captures
- Improved error messages for failed captures

### 3. Fixed Dashboard List View
**File**: `frontend/src/components/DashboardMap.jsx`
- Applied same validation logic to thumbnail display
- Prevents broken image icons in list view

## Testing Steps

### Step 1: Clear Old Data (Optional but Recommended)
If you have old test data with photo issues, clear it:

```javascript
// In MongoDB shell or Compass
db.incidentreports.deleteMany({});
db.emergencyalerts.deleteMany({});
```

### Step 2: Capture a New Photo

1. **Open the Emergency Page**:
   - Navigate to `/emergency/:token` with a valid QR token
   - Or scan a QR code with your phone

2. **Grant Permissions**:
   - Allow camera access when prompted
   - Allow location access when prompted

3. **Wait for Camera to Load**:
   - You should see a live video preview
   - Wait for the GPS indicator to show green with coordinates
   - DO NOT capture until you see the video preview clearly

4. **Capture Photo**:
   - Click "📸 Capture Photo" button
   - Wait for the preview to appear
   - Verify the preview shows your captured image clearly

5. **Check Browser Console**:
   Look for this log message:
   ```
   ✅ Photo captured successfully: {
     imageDataLength: [should be > 10000],
     imageDataPrefix: "data:image/jpeg;base64,...",
     calculatedSize: [should be > 1024],
     sizeInKB: [should be > 1],
     ...
   }
   ```

6. **Submit Report**:
   - Click "Use This Photo"
   - Click "Submit Emergency Report"
   - Wait for success confirmation

### Step 3: Verify on Authority Dashboard

1. **Login as Authority**:
   - Navigate to `/authority/login`
   - Login with authority credentials

2. **Check Dashboard**:
   - You should see the alert on the map (red marker)
   - Or in the list view if map is not available

3. **Click Alert Marker/Card**:
   - Alert details popup should open
   - **Photo should be visible** in the "Scene Photo" section
   - Photo should show with metadata (timestamp, GPS, size)

4. **If Photo Not Showing**:
   - Check the debug info box that appears
   - Note the values shown:
     - Format: should be "image/jpeg"
     - Size: should be > 1024 bytes
     - Data Length: should be > 10000 chars
     - Starts with data:image/: should be "Yes"

### Step 4: Test Photo Download

1. **In Alert Details Popup**:
   - Click "Download Photo & Report" button
   - Two files should download:
     - `emergency-scene-[alert-number]-[timestamp].jpg` (the photo)
     - `emergency-report-[alert-number]-[timestamp].txt` (metadata)

2. **Verify Downloaded Photo**:
   - Open the .jpg file
   - It should show the captured scene
   - If it doesn't open, the photo data is corrupted

## Troubleshooting

### Issue: Photo Preview Not Showing After Capture

**Symptoms**:
- Click capture button
- No preview appears
- Or preview is black/blank

**Causes**:
- Video not fully loaded before capture
- Canvas drawing failed
- Browser compatibility issue

**Solutions**:
1. Wait longer for video to load (look for green GPS indicator)
2. Try a different browser (Chrome/Edge recommended)
3. Check browser console for errors
4. Ensure camera permissions are granted

### Issue: Photo Size is 0 or Very Small

**Symptoms**:
- Console shows `calculatedSize: 0` or very small number
- Photo doesn't display on dashboard
- Debug info shows "Size: 0 bytes"

**Causes**:
- Canvas was empty when captured
- Video frame not rendered yet
- Capture happened too quickly

**Solutions**:
1. Wait for video preview to be clearly visible
2. Wait for GPS lock (green indicator)
3. Try capturing again after a few seconds
4. Check that video element has width/height > 0

### Issue: Photo Shows on Preview but Not on Dashboard

**Symptoms**:
- Photo preview works fine after capture
- Submit succeeds
- Dashboard shows "No Photo Available"

**Causes**:
- Encryption/decryption issue
- Database storage issue
- Alert not linked to incident report

**Solutions**:
1. Check MongoDB data:
   ```javascript
   db.incidentreports.findOne({}, { "photo.size": 1, "alertNumber": 1 })
   ```
2. Check if alert has incidentReportId:
   ```javascript
   db.emergencyalerts.findOne({}, { "incidentReportId": 1, "alertNumber": 1 })
   ```
3. Check backend logs for decryption errors
4. Verify ENCRYPTION_KEY is set in backend .env

### Issue: "Image size too small" Error

**Symptoms**:
- Error message: "Image size too small (XXX bytes). Please try capturing again."
- Capture fails

**Causes**:
- Canvas captured before video frame rendered
- Video resolution too low
- Browser issue

**Solutions**:
1. Wait longer before capturing
2. Ensure good lighting (camera adjusts resolution based on light)
3. Try a different device/browser
4. Check camera settings in browser

## Expected Behavior

### Successful Photo Capture Flow

1. **Camera Opens**: Video preview visible, showing live camera feed
2. **GPS Locks**: Green indicator shows coordinates
3. **Capture**: Button click captures current frame
4. **Preview**: Captured photo shows clearly in preview
5. **Console Log**: Shows size > 1KB, length > 10000
6. **Submit**: Report submits successfully
7. **Dashboard**: Photo visible in alert details
8. **Download**: Photo downloads as valid JPEG

### Console Logs to Look For

**Good Capture**:
```
📹 Video metadata loaded: { videoWidth: 1920, videoHeight: 1080, ... }
📹 Video playing
✅ Photo captured successfully: { 
  imageDataLength: 50000+,
  calculatedSize: 30000+,
  sizeInKB: 30+,
  ...
}
📤 Passing photo to parent component: { hasImageData: true, size: 30000+, ... }
```

**Bad Capture**:
```
❌ Photo capture error: Image size too small (100 bytes)
```
or
```
❌ Photo capture error: Failed to generate valid image data from canvas
```

## MongoDB Verification Queries

### Check Incident Reports with Photos
```javascript
db.incidentreports.find({}).forEach(doc => {
  print(`Alert: ${doc.alertNumber || 'N/A'}`);
  print(`  Photo Size: ${doc.photo?.size || 0} bytes`);
  print(`  Image Data Length: ${doc.photo?.imageData?.length || 0} chars`);
  print(`  Has Image: ${!!doc.photo?.imageData}`);
  print(`  Format: ${doc.photo?.format || 'N/A'}`);
  print(`  Captured: ${doc.photo?.captureTimestamp || 'N/A'}`);
  print('---');
});
```

### Check Alert-Report Linking
```javascript
db.emergencyalerts.aggregate([
  {
    $lookup: {
      from: 'incidentreports',
      localField: 'incidentReportId',
      foreignField: '_id',
      as: 'report'
    }
  },
  {
    $project: {
      alertNumber: 1,
      status: 1,
      hasReport: { $gt: [{ $size: '$report' }, 0] },
      reportPhotoSize: { $arrayElemAt: ['$report.photo.size', 0] }
    }
  }
]).forEach(doc => {
  printjson(doc);
});
```

## Success Criteria

✅ Photo preview shows after capture
✅ Console shows size > 1KB
✅ Submit succeeds without errors
✅ Dashboard shows photo in alert details
✅ Photo download works
✅ Photo is clear and recognizable
✅ GPS coordinates are attached
✅ Timestamp is correct

## Next Steps if Still Failing

1. **Capture logs**: Save browser console output during capture
2. **Check MongoDB**: Run verification queries above
3. **Check backend logs**: Look for encryption/decryption errors
4. **Test on different device**: Try mobile vs desktop
5. **Test on different browser**: Chrome, Firefox, Safari, Edge
6. **Check network**: Ensure photo data is being sent (check Network tab)
