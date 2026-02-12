# Vercel Frontend Deployment Checklist - EmergencyQR

## Quick Reference Guide

This is a condensed checklist for deploying the EmergencyQR frontend to Vercel. For detailed instructions, see `VERCEL_DEPLOYMENT_GUIDE.md`.

---

## Pre-Deployment Checklist

### Prerequisites
- [ ] GitHub repository with EmergencyQR code
- [ ] Backend deployed to Render (Task 19.3 completed)
- [ ] Backend URL documented (e.g., `https://emergencyqr-backend.onrender.com`)
- [ ] Google Maps API key available (optional but recommended)
- [ ] Vercel account created (free at https://vercel.com)

### Local Verification
- [ ] Frontend builds successfully: `cd frontend && npm run build`
- [ ] No build errors or warnings
- [ ] `frontend/dist` directory created
- [ ] Environment variables documented in `frontend/.env.example`

---

## Deployment Steps

### Step 1: Vercel Account Setup
- [ ] Go to https://vercel.com
- [ ] Sign up / Log in with GitHub
- [ ] Authorize Vercel to access repositories

### Step 2: Import Project
- [ ] Click "Add New..." → "Project"
- [ ] Find EmergencyQR repository
- [ ] Click "Import"

### Step 3: Configure Project
- [ ] Framework: Vite (auto-detected)
- [ ] Root Directory: `frontend`
- [ ] Build Command: `npm run build`
- [ ] Output Directory: `dist`
- [ ] Install Command: `npm install`

### Step 4: Environment Variables
- [ ] Add `VITE_API_URL` = `https://your-backend-url.onrender.com`
- [ ] Add `VITE_GOOGLE_MAPS_API_KEY` = `your-google-maps-api-key`
- [ ] Select "Production", "Preview", and "Development" for both
- [ ] Verify no trailing slashes in URLs

### Step 5: Deploy
- [ ] Review all settings
- [ ] Click "Deploy"
- [ ] Wait for build to complete (1-2 minutes)
- [ ] Verify "Deployment Ready" status

### Step 6: Verify Deployment
- [ ] Click "Visit" to open deployed site
- [ ] Homepage loads correctly
- [ ] No console errors in browser DevTools
- [ ] Can navigate to registration page
- [ ] Can navigate to login page

---

## Post-Deployment Configuration

### Update Backend CORS
- [ ] Go to Render dashboard (https://dashboard.render.com)
- [ ] Open backend service
- [ ] Go to "Environment" tab
- [ ] Update `FRONTEND_URL` to Vercel URL
- [ ] Save changes
- [ ] Wait for backend redeploy (~1 minute)

### Document URLs
- [ ] Save Vercel production URL
- [ ] Update project documentation
- [ ] Share URL with team/judges

---

## Testing Checklist

### Basic Functionality
- [ ] Homepage loads
- [ ] Registration page works
- [ ] Login page works
- [ ] Can register new user
- [ ] Can log in with credentials
- [ ] Can create medical profile
- [ ] Can generate QR code
- [ ] QR code displays correctly
- [ ] Can download QR code

### Emergency Flow
- [ ] QR code URL opens in browser
- [ ] Emergency info displays correctly
- [ ] Emergency contacts visible
- [ ] Can trigger emergency alert
- [ ] GPS location captured
- [ ] Success message shows alert number
- [ ] SMS delivered to emergency contacts

### Authority Dashboard
- [ ] Authority login page accessible
- [ ] Can log in as authority
- [ ] Dashboard loads with map
- [ ] Active alerts display on map
- [ ] Can click marker for details
- [ ] Can dispatch ambulance
- [ ] Can mark alert as resolved

### Mobile Testing
- [ ] Test on iPhone Safari
- [ ] Test on Android Chrome
- [ ] QR scanning works with phone camera
- [ ] All buttons are tappable
- [ ] Forms work on mobile

### Error Handling
- [ ] Invalid login shows error
- [ ] Invalid QR token shows error
- [ ] Network errors display toast
- [ ] Loading states work correctly

---

## Configuration Files Checklist

### Root Directory Files
- [ ] `vercel.json` exists at project root
- [ ] Contains correct build command
- [ ] Contains correct output directory
- [ ] Contains SPA rewrites configuration

### Frontend Files
- [ ] `frontend/package.json` has `build` script
- [ ] `frontend/vite.config.js` configured correctly
- [ ] `frontend/.env.example` documents all variables
- [ ] `frontend/.gitignore` excludes `.env`

---

## Environment Variables Reference

| Variable | Value | Required |
|----------|-------|----------|
| `VITE_API_URL` | `https://your-backend.onrender.com` | ✅ Yes |
| `VITE_GOOGLE_MAPS_API_KEY` | `AIza...` | ⚠️ Recommended |

**Important:**
- All frontend env vars MUST start with `VITE_`
- No trailing slashes in URLs
- Backend URL must be HTTPS

---

## Troubleshooting Quick Fixes

### Build Fails
- [ ] Check Root Directory is set to `frontend`
- [ ] Verify all dependencies in `package.json`
- [ ] Check build logs for specific errors

### 404 on Page Refresh
- [ ] Verify `vercel.json` exists at root
- [ ] Check rewrites configuration
- [ ] Redeploy

### CORS Errors
- [ ] Update `FRONTEND_URL` in Render backend
- [ ] Redeploy backend
- [ ] Clear browser cache

### Environment Variables Not Working
- [ ] Verify variables start with `VITE_`
- [ ] Check spelling and capitalization
- [ ] Redeploy after adding variables

### Google Maps Not Loading
- [ ] Verify API key is correct
- [ ] Enable "Maps JavaScript API" in Google Cloud
- [ ] Check browser console for errors

---

## Vercel Dashboard Quick Actions

### View Deployments
1. Go to Vercel dashboard
2. Select project
3. Click "Deployments" tab

### Update Environment Variables
1. Go to Settings → Environment Variables
2. Click "Edit" next to variable
3. Update value
4. Save and redeploy

### Rollback Deployment
1. Go to Deployments tab
2. Find previous working deployment
3. Click "..." → "Promote to Production"

### View Logs
1. Select deployment
2. Click "Logs" tab
3. Check for errors

---

## Performance Checklist

### Vercel Automatic Optimizations
- [ ] HTTPS enabled (automatic)
- [ ] CDN distribution (automatic)
- [ ] Gzip compression (automatic)
- [ ] HTTP/2 support (automatic)

### Manual Optimizations
- [ ] Images optimized
- [ ] Bundle size reasonable (<500KB)
- [ ] No console errors
- [ ] Fast load time (<3 seconds on 3G)

---

## Demo Preparation Checklist

### Before Demo
- [ ] Test complete user flow
- [ ] Test on multiple devices
- [ ] Print QR codes
- [ ] Prepare test accounts
- [ ] Document all URLs
- [ ] Clear browser cache
- [ ] Test in incognito mode

### During Demo
- [ ] Use prepared test accounts
- [ ] Have backup QR codes ready
- [ ] Monitor Vercel deployment status
- [ ] Have troubleshooting guide handy

---

## Requirements Validation

**Requirement 13.1:** Deploy frontend to Vercel with public HTTPS URL

- [ ] Frontend deployed to Vercel
- [ ] Public HTTPS URL accessible
- [ ] Environment variables configured
- [ ] Build command set correctly
- [ ] Deployment verified and tested

---

## Deployment URLs

**Production Frontend:**
```
https://emergencyqr.vercel.app
```
(Replace with your actual URL)

**Production Backend:**
```
https://emergencyqr-backend.onrender.com
```
(From Task 19.3)

---

## Next Steps

After completing deployment:

- [ ] Document Vercel URL
- [ ] Update backend CORS
- [ ] Test all user flows
- [ ] Mark Task 19.4 as complete
- [ ] Proceed to Task 19.5
- [ ] Continue to Task 20 (E2E testing)

---

## Quick Commands

### Test Local Build
```bash
cd frontend
npm install
npm run build
npm run preview
```

### Check Environment Variables
```bash
cat frontend/.env.example
```

### Generate JWT Secret (for backend)
```bash
node backend/scripts/generate-jwt-secret.js
```

---

## Support Resources

- **Vercel Docs:** https://vercel.com/docs
- **Vite Docs:** https://vitejs.dev
- **Deployment Guide:** `VERCEL_DEPLOYMENT_GUIDE.md`
- **Backend Guide:** `RENDER_DEPLOYMENT_GUIDE.md`

---

## Status Tracking

**Task:** 19.4 Deploy frontend to Vercel  
**Status:** ⏳ In Progress  
**Estimated Time:** 10-15 minutes  
**Difficulty:** Easy

**Completion Criteria:**
- [ ] Frontend deployed to Vercel
- [ ] Public HTTPS URL works
- [ ] Environment variables configured
- [ ] Backend CORS updated
- [ ] All tests passing
- [ ] Task marked complete

---

**Last Updated:** Task 19.4 Implementation  
**Next Task:** 19.5 Environment variable testing
