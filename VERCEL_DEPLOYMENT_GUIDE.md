# Vercel Frontend Deployment Guide - EmergencyQR

## Overview

This guide walks you through deploying the EmergencyQR frontend to Vercel, a cloud platform optimized for React and Vite applications. Vercel provides automatic deployments from Git, instant HTTPS, and global CDN distribution.

## Prerequisites

Before starting, ensure you have:

- ✅ GitHub repository with EmergencyQR code
- ✅ Backend deployed to Render (Task 19.3 completed)
- ✅ Backend URL available (e.g., `https://emergencyqr-backend.onrender.com`)
- ✅ Google Maps API key (optional, for authority dashboard)
- ✅ Vercel account (free - sign up at https://vercel.com)

## Step-by-Step Deployment

### Step 1: Sign Up / Log In to Vercel

1. Go to https://vercel.com
2. Click "Sign Up" (or "Log In" if you have an account)
3. Choose "Continue with GitHub" for easiest integration
4. Authorize Vercel to access your GitHub repositories

### Step 2: Import Your Project

1. From Vercel dashboard, click "Add New..." → "Project"
2. Find your EmergencyQR repository in the list
3. Click "Import" next to your repository

**If you don't see your repository:**
- Click "Adjust GitHub App Permissions"
- Grant access to your repository
- Return to Vercel and refresh

### Step 3: Configure Project Settings

Vercel will auto-detect your project settings. Verify/update these:

**Framework Preset:**
```
Framework: Vite
```

**Root Directory:**
```
Root Directory: frontend
```
(Click "Edit" next to Root Directory and enter `frontend`)

**Build and Output Settings:**
```
Build Command: npm run build
Output Directory: dist
Install Command: npm install
```

**Node.js Version:**
```
Node.js Version: 18.x (default is fine)
```

### Step 4: Configure Environment Variables

This is the **most critical step**. Click "Environment Variables" and add:

#### Required Variables

**1. VITE_API_URL** (REQUIRED)
```
Name: VITE_API_URL
Value: https://your-backend-url.onrender.com
```
⚠️ **Important:** 
- Replace with your actual Render backend URL from Task 19.3
- Do NOT include trailing slash
- Must start with `https://`

**2. VITE_GOOGLE_MAPS_API_KEY** (REQUIRED for Authority Dashboard)
```
Name: VITE_GOOGLE_MAPS_API_KEY
Value: your-google-maps-api-key
```
⚠️ **Important:**
- Get from Google Cloud Console: https://console.cloud.google.com/
- Enable "Maps JavaScript API"
- If you don't have this yet, you can add it later

**Environment Selection:**
- Select "Production", "Preview", and "Development" for all variables
- This ensures they work in all deployment environments

### Step 5: Deploy

1. Review all settings
2. Click "Deploy"
3. Wait for build to complete (typically 1-2 minutes)

**Build Process:**
```
1. Installing dependencies... ⏳
2. Building application... ⏳
3. Uploading to CDN... ⏳
4. Deployment ready! ✅
```

### Step 6: Verify Deployment

Once deployment completes:

1. Vercel will show your deployment URL (e.g., `https://emergencyqr.vercel.app`)
2. Click "Visit" to open your deployed application
3. You should see the EmergencyQR homepage

**Test these pages:**
- ✅ Homepage loads
- ✅ Registration page works
- ✅ Login page works
- ✅ Can register a new user
- ✅ Can create medical profile
- ✅ Can generate QR code

### Step 7: Update Backend CORS Configuration

**CRITICAL:** Your backend needs to allow requests from your Vercel URL.

1. Go to Render dashboard (https://dashboard.render.com)
2. Open your backend service
3. Go to "Environment" tab
4. Find `FRONTEND_URL` variable
5. Update value to your Vercel URL: `https://emergencyqr.vercel.app`
6. Click "Save Changes"
7. Wait for backend to redeploy (~1 minute)

**Without this step, API calls will fail with CORS errors!**

### Step 8: Configure Custom Domain (Optional)

If you have a custom domain:

1. In Vercel project settings, go to "Domains"
2. Click "Add Domain"
3. Enter your domain (e.g., `emergencyqr.com`)
4. Follow DNS configuration instructions
5. Wait for DNS propagation (5-60 minutes)

## Vercel Configuration Files

### vercel.json

The project includes a `vercel.json` file at the root:

```json
{
  "buildCommand": "cd frontend && npm install && npm run build",
  "outputDirectory": "frontend/dist",
  "framework": "vite",
  "rewrites": [
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ]
}
```

**What this does:**
- Tells Vercel to build from the `frontend` directory
- Configures SPA routing (all routes go to index.html)
- Optimizes for Vite framework

## Environment Variables Reference

### Complete List

| Variable | Required | Description | Example |
|----------|----------|-------------|---------|
| `VITE_API_URL` | ✅ Yes | Backend API URL | `https://emergencyqr-backend.onrender.com` |
| `VITE_GOOGLE_MAPS_API_KEY` | ⚠️ Recommended | Google Maps API key | `AIza...` |

### How to Update Environment Variables

1. Go to Vercel dashboard
2. Select your project
3. Go to "Settings" → "Environment Variables"
4. Click "Edit" next to variable you want to change
5. Update value
6. Click "Save"
7. Redeploy (Vercel will prompt you)

## Automatic Deployments

Vercel automatically deploys when you push to GitHub:

**Production Deployments:**
- Triggered by pushes to `main` branch
- URL: `https://emergencyqr.vercel.app` (your production URL)

**Preview Deployments:**
- Triggered by pushes to other branches or pull requests
- URL: `https://emergencyqr-git-branch-name.vercel.app`
- Perfect for testing before merging

**To disable automatic deployments:**
- Go to Settings → Git
- Configure deployment branches

## Troubleshooting

### Issue: Build Fails with "Cannot find module"

**Cause:** Root directory not set correctly

**Solution:**
1. Go to Settings → General
2. Set Root Directory to `frontend`
3. Redeploy

### Issue: "404 Not Found" on page refresh

**Cause:** SPA routing not configured

**Solution:**
- Ensure `vercel.json` exists at project root
- Check rewrites configuration
- Redeploy

### Issue: API calls fail with CORS errors

**Cause:** Backend CORS not configured for Vercel URL

**Solution:**
1. Update `FRONTEND_URL` in Render backend
2. Redeploy backend
3. Clear browser cache
4. Test again

### Issue: Environment variables not working

**Cause:** Variables not prefixed with `VITE_`

**Solution:**
- All frontend env vars MUST start with `VITE_`
- Example: `VITE_API_URL`, not `API_URL`
- Redeploy after fixing

### Issue: Google Maps not loading

**Cause:** Missing or invalid API key

**Solution:**
1. Get API key from Google Cloud Console
2. Enable "Maps JavaScript API"
3. Add `VITE_GOOGLE_MAPS_API_KEY` to Vercel
4. Redeploy

### Issue: Slow cold starts

**Cause:** Render backend on free tier spins down

**Solution:**
- This is expected behavior
- First request after 15 minutes takes ~30 seconds
- Consider upgrading Render to paid tier for production

## Performance Optimization

### Vercel Automatically Provides:

- ✅ Global CDN distribution
- ✅ Automatic HTTPS/SSL
- ✅ Gzip/Brotli compression
- ✅ Image optimization
- ✅ Edge caching
- ✅ HTTP/2 support

### Additional Optimizations:

**1. Enable Analytics (Optional)**
- Go to Analytics tab in Vercel
- Enable Web Analytics
- Track page views and performance

**2. Configure Caching**
- Static assets cached automatically
- API responses cached at edge when possible

**3. Monitor Performance**
- Use Vercel Speed Insights
- Check Core Web Vitals
- Optimize based on metrics

## Testing Checklist

After deployment, test these flows:

### User Flow Testing

- [ ] Homepage loads correctly
- [ ] Can navigate to registration page
- [ ] Can register new user
- [ ] Redirected to medical profile page after registration
- [ ] Can create medical profile
- [ ] Can generate QR code
- [ ] QR code image displays correctly
- [ ] Can download QR code
- [ ] Can log out and log back in
- [ ] Can update medical profile

### Emergency Flow Testing

- [ ] Can scan QR code (test with phone camera)
- [ ] Emergency info page loads
- [ ] Victim information displays correctly
- [ ] Emergency contacts display correctly
- [ ] Can trigger emergency alert
- [ ] GPS location captured
- [ ] Success message shows alert number
- [ ] SMS sent to emergency contacts (verify with real phone)

### Authority Flow Testing

- [ ] Can access authority login page
- [ ] Can log in as authority
- [ ] Dashboard loads with map
- [ ] Active alerts display on map
- [ ] Can click marker to see details
- [ ] Can dispatch ambulance
- [ ] Can mark alert as resolved
- [ ] Map updates in real-time

### Mobile Testing

- [ ] Test on iPhone Safari
- [ ] Test on Android Chrome
- [ ] Test on tablet
- [ ] All buttons are tappable (44px minimum)
- [ ] Forms work on mobile keyboard
- [ ] QR scanning works with native camera

### Network Testing

- [ ] Test on 3G network (slow connection)
- [ ] Test with poor GPS signal
- [ ] Test with intermittent connectivity
- [ ] Loading states display correctly
- [ ] Error messages are clear

## Deployment URLs

After successful deployment, document your URLs:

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

**Test QR Code URL Format:**
```
https://emergencyqr.vercel.app/emergency/[32-char-token]
```

## Vercel Dashboard Features

### Useful Tabs:

**Deployments:**
- View all deployments (production and preview)
- See build logs
- Rollback to previous deployment

**Analytics:**
- Page views
- Unique visitors
- Top pages
- Performance metrics

**Logs:**
- Real-time function logs
- Error tracking
- Request logs

**Settings:**
- Environment variables
- Custom domains
- Git integration
- Build settings

## Cost and Limits

### Vercel Free Tier:

- ✅ Unlimited deployments
- ✅ 100 GB bandwidth/month
- ✅ Automatic HTTPS
- ✅ Global CDN
- ✅ Preview deployments
- ✅ No credit card required

**Sufficient for:**
- Hackathon demos
- Small projects
- Testing and development

**Upgrade if you need:**
- More bandwidth (>100 GB/month)
- Team collaboration features
- Advanced analytics
- Priority support

## Integration with Backend

### API Communication

The frontend communicates with backend via:

**Base URL:** Set in `VITE_API_URL`

**Example API calls:**
```javascript
// Registration
POST ${VITE_API_URL}/api/auth/register

// QR Generation
POST ${VITE_API_URL}/api/qr/generate

// Emergency Info
GET ${VITE_API_URL}/api/qr/emergency/:token
```

**CORS Configuration:**
- Backend must allow requests from Vercel URL
- Set `FRONTEND_URL` in Render backend
- Include credentials in requests

## Security Best Practices

### Environment Variables:

- ✅ Never commit `.env` files to Git
- ✅ Use Vercel's environment variable system
- ✅ Rotate API keys regularly
- ✅ Use different keys for production and development

### API Security:

- ✅ Backend uses HTTPS only
- ✅ JWT tokens for authentication
- ✅ CORS properly configured
- ✅ Input validation on both frontend and backend

## Rollback Procedure

If deployment has issues:

1. Go to Vercel dashboard
2. Click "Deployments" tab
3. Find last working deployment
4. Click "..." menu
5. Select "Promote to Production"
6. Confirm rollback

**Instant rollback** - no rebuild required!

## Continuous Deployment Workflow

### Recommended Git Workflow:

```
main branch → Production deployment (emergencyqr.vercel.app)
feature branches → Preview deployments (emergencyqr-git-feature.vercel.app)
```

**Process:**
1. Create feature branch
2. Make changes
3. Push to GitHub
4. Vercel creates preview deployment
5. Test preview URL
6. Merge to main when ready
7. Automatic production deployment

## Demo Preparation

### Before Hackathon Demo:

1. **Test Everything:**
   - Run through complete user flow
   - Test on multiple devices
   - Verify SMS delivery
   - Check authority dashboard

2. **Prepare Backup:**
   - Print QR codes
   - Save test user credentials
   - Document all URLs
   - Have backup plan if network fails

3. **Monitor Performance:**
   - Check Vercel analytics
   - Monitor Render backend logs
   - Ensure no errors

4. **Optimize for Demo:**
   - Clear browser cache
   - Use incognito mode
   - Have multiple test accounts ready
   - Prepare demo script

## Support and Resources

### Vercel Documentation:
- https://vercel.com/docs
- https://vercel.com/docs/frameworks/vite

### Vercel Support:
- Community: https://github.com/vercel/vercel/discussions
- Twitter: @vercel
- Email: support@vercel.com

### EmergencyQR Documentation:
- `README.md` - Project overview
- `ENVIRONMENT_SETUP.md` - Environment configuration
- `RENDER_DEPLOYMENT_GUIDE.md` - Backend deployment

## Requirements Validation

**Requirement 13.1:** ✅ Deploy frontend to Vercel with public HTTPS URL

This guide ensures:
- ✅ Frontend deployed to Vercel
- ✅ Public HTTPS URL provided
- ✅ Environment variables configured
- ✅ Build command set correctly
- ✅ Deployment verified and tested

## Next Steps

After completing this deployment:

1. ✅ Document your Vercel URL
2. ✅ Update backend CORS configuration
3. ✅ Test complete user flows
4. ✅ Mark Task 19.4 as complete
5. ⏭️ Proceed to Task 19.5 (Environment variable testing)
6. ⏭️ Continue to Task 20 (End-to-end testing)

## Conclusion

Your EmergencyQR frontend is now deployed to Vercel with:
- ✅ Automatic HTTPS
- ✅ Global CDN distribution
- ✅ Automatic deployments from Git
- ✅ Environment variables configured
- ✅ Production-ready performance

**The application is now live and accessible to anyone with the URL!**

Test thoroughly, prepare your demo, and get ready to save lives! 🚨

---

**Deployment Status:** Ready for Manual Deployment  
**Estimated Time:** 10-15 minutes  
**Difficulty:** Easy (follow the guide)  
**Platform:** Vercel (https://vercel.com)
