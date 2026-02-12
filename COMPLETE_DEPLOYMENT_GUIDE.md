# Complete Deployment Guide - EmergencyQR

## Overview

This guide walks you through deploying the complete EmergencyQR application to production:
- **Backend**: Deploy to Render (free tier)
- **Frontend**: Deploy to Vercel (free tier)
- **Database**: MongoDB Atlas (free tier)

**Total Cost**: $0 (all free tiers)  
**Total Time**: 30-45 minutes  
**Difficulty**: Easy (step-by-step instructions)

---

## Prerequisites

Before starting, ensure you have:

- ✅ GitHub account with your code pushed
- ✅ GitHub repository URL: `https://github.com/VineetC137/ROAD_SAFETY_PLATFORM-AISSMS-HACKATHON-PROTOTYPE`
- ✅ Email address for account signups
- ✅ Phone number for testing SMS (optional)

---

## Deployment Architecture

```
┌─────────────────┐
│   User Browser  │
└────────┬────────┘
         │
         ├──────────────────────────────┐
         │                              │
         ▼                              ▼
┌─────────────────┐          ┌─────────────────┐
│  Vercel         │          │  Render         │
│  (Frontend)     │◄────────►│  (Backend)      │
│  React + Vite   │   HTTPS  │  Node.js + API  │
└─────────────────┘          └────────┬────────┘
                                      │
                                      ▼
                             ┌─────────────────┐
                             │  MongoDB Atlas  │
                             │  (Database)     │
                             └─────────────────┘
```

---

## Part 1: Database Setup (MongoDB Atlas)

### Step 1.1: Create MongoDB Atlas Account

1. Go to https://www.mongodb.com/cloud/atlas
2. Click "Try Free" or "Sign Up"
3. Sign up with Google/GitHub or email
4. Complete email verification

### Step 1.2: Create a Cluster

1. After login, click "Build a Database"
2. Choose **FREE** tier (M0 Sandbox)
3. Select cloud provider: **AWS** (recommended)
4. Select region: Choose closest to your location (e.g., Mumbai for India)
5. Cluster name: `EmergencyQR` (or keep default)
6. Click "Create"
7. Wait 3-5 minutes for cluster creation

### Step 1.3: Create Database User

1. Click "Database Access" in left sidebar
2. Click "Add New Database User"
3. Authentication Method: **Password**
4. Username: `emergencyqr-admin`
5. Password: Click "Autogenerate Secure Password" and **SAVE IT**
6. Database User Privileges: **Read and write to any database**
7. Click "Add User"

### Step 1.4: Configure Network Access

1. Click "Network Access" in left sidebar
2. Click "Add IP Address"
3. Click "Allow Access from Anywhere" (0.0.0.0/0)
4. Confirm: This is needed for Render to connect
5. Click "Confirm"

### Step 1.5: Get Connection String

1. Click "Database" in left sidebar
2. Click "Connect" button on your cluster
3. Choose "Connect your application"
4. Driver: **Node.js**, Version: **4.1 or later**
5. Copy the connection string (looks like):
   ```
   mongodb+srv://emergencyqr-admin:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```
6. **IMPORTANT**: Replace `<password>` with your actual password
7. Add database name: Change `/?retryWrites` to `/emergencyqr?retryWrites`
8. Final format:
   ```
   mongodb+srv://emergencyqr-admin:YOUR_PASSWORD@cluster0.xxxxx.mongodb.net/emergencyqr?retryWrites=true&w=majority
   ```
9. **SAVE THIS** - you'll need it for backend deployment

---

## Part 2: Backend Deployment (Render)

### Step 2.1: Create Render Account

1. Go to https://render.com
2. Click "Get Started"
3. Sign up with GitHub (recommended for easy deployment)
4. Authorize Render to access your repositories

### Step 2.2: Create Web Service

1. From Render dashboard, click "New +"
2. Select "Web Service"
3. Connect your GitHub repository
4. Find: `ROAD_SAFETY_PLATFORM-AISSMS-HACKATHON-PROTOTYPE`
5. Click "Connect"

### Step 2.3: Configure Service Settings

**Basic Settings:**
- Name: `emergencyqr-backend` (or your choice)
- Region: Choose closest to you
- Branch: `main`
- Root Directory: `backend`
- Runtime: **Node**
- Build Command: `npm install`
- Start Command: `npm start`

**Instance Type:**
- Select **Free** tier

### Step 2.4: Add Environment Variables

Click "Advanced" and add these environment variables:

| Variable Name | Value | Notes |
|--------------|-------|-------|
| `MONGODB_URI` | Your MongoDB connection string from Step 1.5 | REQUIRED |
| `JWT_SECRET` | Generate random string | See below |
| `ENCRYPTION_KEY` | Generate random string | See below |
| `TWILIO_ACCOUNT_SID` | Your Twilio SID (or leave empty) | Optional |
| `TWILIO_AUTH_TOKEN` | Your Twilio token (or leave empty) | Optional |
| `TWILIO_PHONE_NUMBER` | Your Twilio number (or leave empty) | Optional |
| `EMERGENCY_AUTHORITY_PHONE` | `+919876543210` | Your phone number |
| `PORT` | `5000` | Default port |
| `NODE_ENV` | `production` | Production mode |
| `FRONTEND_URL` | `https://your-app.vercel.app` | Will update later |

**Generate JWT_SECRET and ENCRYPTION_KEY:**

Run these commands locally:
```bash
# Generate JWT_SECRET
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# Generate ENCRYPTION_KEY  
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Copy the output and paste as values.

### Step 2.5: Deploy Backend

1. Click "Create Web Service"
2. Wait for deployment (5-10 minutes)
3. Watch the logs for any errors
4. Once deployed, you'll see: "Your service is live 🎉"
5. **SAVE YOUR BACKEND URL**: `https://emergencyqr-backend.onrender.com`

### Step 2.6: Test Backend

1. Open your backend URL in browser
2. You should see: `{"message":"EmergencyQR API is running"}`
3. Test health endpoint: `https://your-backend.onrender.com/health`
4. Should return: `{"status":"ok"}`

---

## Part 3: Frontend Deployment (Vercel)

### Step 3.1: Create Vercel Account

1. Go to https://vercel.com
2. Click "Sign Up"
3. Choose "Continue with GitHub"
4. Authorize Vercel to access your repositories

### Step 3.2: Import Project

1. From Vercel dashboard, click "Add New..." → "Project"
2. Find your repository: `ROAD_SAFETY_PLATFORM-AISSMS-HACKATHON-PROTOTYPE`
3. Click "Import"

### Step 3.3: Configure Project Settings

**Framework Preset:**
- Framework: **Vite** (auto-detected)

**Root Directory:**
- Click "Edit" next to Root Directory
- Enter: `frontend`
- Click "Continue"

**Build Settings:**
- Build Command: `npm run build` (auto-filled)
- Output Directory: `dist` (auto-filled)
- Install Command: `npm install` (auto-filled)

### Step 3.4: Add Environment Variables

Click "Environment Variables" and add:

| Variable Name | Value | Environment |
|--------------|-------|-------------|
| `VITE_API_URL` | Your Render backend URL | Production, Preview, Development |
| `VITE_GOOGLE_MAPS_API_KEY` | Your Google Maps key (optional) | Production, Preview, Development |

**Example:**
- `VITE_API_URL` = `https://emergencyqr-backend.onrender.com`
- `VITE_GOOGLE_MAPS_API_KEY` = `AIzaSyC...` (or leave empty)

**IMPORTANT**: 
- No trailing slash in `VITE_API_URL`
- Must start with `https://`
- Select all three environments for each variable

### Step 3.5: Deploy Frontend

1. Click "Deploy"
2. Wait for build (2-3 minutes)
3. Watch build logs for errors
4. Once complete: "Congratulations! Your project has been deployed"
5. **SAVE YOUR FRONTEND URL**: `https://your-app.vercel.app`

### Step 3.6: Test Frontend

1. Click "Visit" to open your deployed app
2. You should see the EmergencyQR homepage
3. Test navigation:
   - Click "Register" - should load registration page
   - Click "Login" - should load login page
4. Check browser console for errors (F12)

---

## Part 4: Connect Frontend and Backend

### Step 4.1: Update Backend CORS

Your backend needs to allow requests from your Vercel URL.

1. Go to Render dashboard: https://dashboard.render.com
2. Click on your backend service
3. Click "Environment" tab
4. Find `FRONTEND_URL` variable
5. Click "Edit"
6. Update value to your Vercel URL: `https://your-app.vercel.app`
7. Click "Save Changes"
8. Wait for automatic redeploy (~1 minute)

### Step 4.2: Verify Connection

1. Open your Vercel frontend URL
2. Try to register a new user:
   - Email: `test@example.com`
   - Password: `Test123!`
3. If successful, you'll be redirected to medical profile page
4. This confirms frontend ↔ backend connection works!

---

## Part 5: Optional - Twilio SMS Setup

If you want SMS notifications to work:

### Step 5.1: Create Twilio Account

1. Go to https://www.twilio.com/try-twilio
2. Sign up for free trial
3. Verify your email and phone number
4. Complete onboarding

### Step 5.2: Get Credentials

1. From Twilio Console: https://console.twilio.com
2. Find "Account SID" and "Auth Token"
3. Click "Get a Trial Number" to get a phone number
4. **SAVE THESE**:
   - Account SID (starts with AC...)
   - Auth Token
   - Phone Number (format: +1234567890)

### Step 5.3: Update Backend Environment

1. Go to Render dashboard
2. Click your backend service
3. Go to "Environment" tab
4. Update these variables:
   - `TWILIO_ACCOUNT_SID` = Your Account SID
   - `TWILIO_AUTH_TOKEN` = Your Auth Token
   - `TWILIO_PHONE_NUMBER` = Your Twilio number
5. Click "Save Changes"
6. Wait for redeploy

### Step 5.4: Add Verified Numbers (Trial Account)

Twilio trial accounts can only send SMS to verified numbers:

1. Go to Twilio Console
2. Click "Phone Numbers" → "Verified Caller IDs"
3. Click "Add a new number"
4. Enter your phone number
5. Verify with OTP
6. Now SMS will work to this number!

---

## Part 6: Testing Deployment

### Test 1: User Registration Flow

1. Open your Vercel URL
2. Click "Register"
3. Fill in details:
   - Email: `demo@example.com`
   - Password: `Demo123!`
4. Click "Register"
5. ✅ Should redirect to medical profile page

### Test 2: Medical Profile Creation

1. Fill in medical profile:
   - Full Name: `John Doe`
   - Blood Type: `O+`
   - Allergies: `Penicillin`
   - Medical Conditions: `Diabetes`
   - Emergency Contact: `Jane Doe, +919876543210`
2. Click "Generate QR Code"
3. ✅ Should show QR code

### Test 3: QR Code Scanning

1. Copy the QR code URL (or scan with phone)
2. Open in new browser/phone
3. ✅ Should show emergency information page
4. Click "Trigger Emergency Alert"
5. ✅ Should show success message with alert number

### Test 4: Authority Dashboard

1. Create authority user (see below)
2. Go to `/authority/login`
3. Login with authority credentials
4. ✅ Should show dashboard with map
5. ✅ Should see active alerts on map

---

## Part 7: Create Authority User

You need to create an authority user to access the dashboard.

### Option 1: Using Render Shell

1. Go to Render dashboard
2. Click your backend service
3. Click "Shell" tab (top right)
4. Wait for shell to connect
5. Run:
   ```bash
   node scripts/create-authority-user.js
   ```
6. Follow prompts to create authority user

### Option 2: Using MongoDB Atlas

1. Go to MongoDB Atlas dashboard
2. Click "Browse Collections"
3. Find `emergencyqr` database → `users` collection
4. Click "Insert Document"
5. Paste this JSON (change email/password):
   ```json
   {
     "email": "authority@emergency.com",
     "password": "$2a$10$...",
     "role": "authority",
     "createdAt": {"$date": "2024-01-01T00:00:00.000Z"}
   }
   ```
6. For password hash, use bcrypt online tool or create via script

### Option 3: Local Script (Easiest)

1. Update your local `backend/.env` with production MongoDB URI
2. Run locally:
   ```bash
   cd backend
   node scripts/create-authority-user.js
   ```
3. Enter email: `authority@emergency.com`
4. Enter password: `Authority123!`
5. User created in production database!

---

## Part 8: Custom Domain (Optional)

### For Vercel (Frontend)

1. Go to Vercel project settings
2. Click "Domains" tab
3. Click "Add Domain"
4. Enter your domain: `emergencyqr.com`
5. Follow DNS configuration instructions
6. Add CNAME record to your domain registrar
7. Wait for DNS propagation (5-60 minutes)

### For Render (Backend)

1. Go to Render service settings
2. Click "Custom Domains"
3. Click "Add Custom Domain"
4. Enter: `api.emergencyqr.com`
5. Add CNAME record to your domain registrar
6. Wait for SSL certificate provisioning

---

## Deployment Checklist

### Pre-Deployment
- [x] Code pushed to GitHub
- [x] MongoDB Atlas account created
- [x] Render account created
- [x] Vercel account created

### Database Setup
- [ ] MongoDB cluster created
- [ ] Database user created
- [ ] Network access configured (0.0.0.0/0)
- [ ] Connection string saved

### Backend Deployment
- [ ] Render web service created
- [ ] Environment variables configured
- [ ] Backend deployed successfully
- [ ] Backend URL saved
- [ ] Health endpoint tested

### Frontend Deployment
- [ ] Vercel project imported
- [ ] Root directory set to `frontend`
- [ ] Environment variables configured
- [ ] Frontend deployed successfully
- [ ] Frontend URL saved
- [ ] Homepage loads correctly

### Integration
- [ ] Backend CORS updated with Vercel URL
- [ ] Frontend can connect to backend
- [ ] User registration works
- [ ] QR code generation works
- [ ] Emergency alert works

### Optional
- [ ] Twilio SMS configured
- [ ] Authority user created
- [ ] Authority dashboard accessible
- [ ] Custom domain configured

---

## Troubleshooting

### Backend Issues

**Issue: Build fails on Render**
- Check build logs for specific error
- Verify `package.json` has all dependencies
- Ensure `npm start` script exists

**Issue: Backend returns 500 errors**
- Check Render logs (Logs tab)
- Verify MongoDB connection string is correct
- Ensure all required env vars are set

**Issue: MongoDB connection fails**
- Verify connection string format
- Check password has no special characters (or URL encode them)
- Ensure IP whitelist includes 0.0.0.0/0

### Frontend Issues

**Issue: Build fails on Vercel**
- Check build logs
- Verify `frontend` root directory is set
- Ensure `package.json` has build script

**Issue: Blank page after deployment**
- Check browser console for errors
- Verify `VITE_API_URL` is set correctly
- Check `vercel.json` rewrites configuration

**Issue: API calls fail (CORS errors)**
- Update `FRONTEND_URL` in Render backend
- Redeploy backend
- Clear browser cache
- Verify URL has no trailing slash

### SMS Issues

**Issue: SMS not sending**
- Check Twilio credentials are correct
- Verify phone number format (+1234567890)
- For trial accounts, verify recipient number
- Check Render logs for Twilio errors

---

## Production URLs

After deployment, document your URLs:

**Frontend (Vercel):**
```
https://your-app.vercel.app
```

**Backend (Render):**
```
https://emergencyqr-backend.onrender.com
```

**Database (MongoDB Atlas):**
```
mongodb+srv://emergencyqr-admin:password@cluster0.xxxxx.mongodb.net/emergencyqr
```

---

## Environment Variables Summary

### Backend (Render)

```env
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/emergencyqr?retryWrites=true&w=majority
JWT_SECRET=<generated-64-char-hex>
ENCRYPTION_KEY=<generated-64-char-hex>
TWILIO_ACCOUNT_SID=AC... (optional)
TWILIO_AUTH_TOKEN=... (optional)
TWILIO_PHONE_NUMBER=+1234567890 (optional)
EMERGENCY_AUTHORITY_PHONE=+919876543210
PORT=5000
NODE_ENV=production
FRONTEND_URL=https://your-app.vercel.app
```

### Frontend (Vercel)

```env
VITE_API_URL=https://emergencyqr-backend.onrender.com
VITE_GOOGLE_MAPS_API_KEY=AIza... (optional)
```

---

## Cost Breakdown

| Service | Tier | Cost | Limits |
|---------|------|------|--------|
| MongoDB Atlas | M0 Free | $0 | 512 MB storage |
| Render | Free | $0 | 750 hours/month, spins down after 15 min |
| Vercel | Hobby | $0 | 100 GB bandwidth/month |
| Twilio | Trial | $0 | Limited SMS, verified numbers only |
| **TOTAL** | | **$0** | Sufficient for hackathon/demo |

---

## Performance Notes

### Render Free Tier
- Backend spins down after 15 minutes of inactivity
- First request after spin-down takes 30-60 seconds
- Subsequent requests are fast
- For hackathon demo: Make a request 2 minutes before demo to wake it up

### Vercel Free Tier
- Frontend is always fast (CDN cached)
- No cold starts
- Global distribution

---

## Security Checklist

- [ ] JWT_SECRET is strong random string (not default)
- [ ] ENCRYPTION_KEY is strong random string (not default)
- [ ] MongoDB password is strong
- [ ] `.env` files not committed to Git
- [ ] Twilio credentials kept secret
- [ ] CORS configured correctly (only your frontend URL)

---

## Next Steps

After deployment:

1. **Test Everything**: Run through all user flows
2. **Create Test Data**: Register users, create profiles, generate QR codes
3. **Print QR Codes**: For demo purposes
4. **Prepare Demo Script**: Practice your presentation
5. **Monitor Logs**: Check Render and Vercel logs for errors
6. **Share URLs**: Send to judges/team members

---

## Support Resources

- **MongoDB Atlas Docs**: https://docs.atlas.mongodb.com/
- **Render Docs**: https://render.com/docs
- **Vercel Docs**: https://vercel.com/docs
- **Twilio Docs**: https://www.twilio.com/docs

---

## Conclusion

Your EmergencyQR application is now fully deployed and accessible worldwide! 🎉

- ✅ Backend running on Render with MongoDB Atlas
- ✅ Frontend running on Vercel with global CDN
- ✅ HTTPS enabled on both
- ✅ Ready for production use

**Deployment Status**: Complete  
**Total Time**: ~30-45 minutes  
**Total Cost**: $0

Good luck with your hackathon! 🚀

