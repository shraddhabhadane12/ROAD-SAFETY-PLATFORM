# Render Deployment Quick Checklist

## Pre-Deployment

- [ ] Code pushed to GitHub repository
- [ ] MongoDB Atlas connection string ready
- [ ] Twilio credentials ready (Account SID, Auth Token, Phone Number)
- [ ] JWT secret generated

## Render Configuration

### Basic Settings
- [ ] Service name: `emergencyqr-backend`
- [ ] Region selected (closest to target users)
- [ ] Branch: `main`
- [ ] Root Directory: `backend`
- [ ] Runtime: `Node`

### Build Settings
- [ ] Build Command: `npm install`
- [ ] Start Command: `npm start`

### Environment Variables
- [ ] `MONGODB_URI` = `mongodb+srv://...`
- [ ] `JWT_SECRET` = (32-character random string)
- [ ] `TWILIO_ACCOUNT_SID` = `AC...`
- [ ] `TWILIO_AUTH_TOKEN` = (your auth token)
- [ ] `TWILIO_PHONE_NUMBER` = `+1234567890`
- [ ] `NODE_ENV` = `production`
- [ ] `FRONTEND_URL` = (will update after frontend deployment)

## Deployment

- [ ] Click "Create Web Service"
- [ ] Wait for build to complete (2-5 minutes)
- [ ] Check for "Live" status

## Verification

- [ ] Health check works: `https://your-url.onrender.com/health`
- [ ] Returns: `{"success":true,"message":"EmergencyQR API is running"}`
- [ ] Test registration endpoint with curl/Postman
- [ ] Check logs for any errors
- [ ] MongoDB connection successful (check logs)

## Post-Deployment

- [ ] Backend URL saved: `https://________________.onrender.com`
- [ ] URL shared with team/documented
- [ ] Ready for frontend deployment (task 19.4)

## Quick Test Commands

```bash
# Health check
curl https://your-backend-url.onrender.com/health

# Test registration
curl -X POST https://your-backend-url.onrender.com/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test","email":"test@example.com","phone":"1234567890","password":"test1234"}'
```

## Troubleshooting Quick Fixes

**Build fails:** Check Root Directory is set to `backend`

**Crashes on start:** Check environment variables are all set

**MongoDB error:** Verify connection string and IP whitelist (0.0.0.0/0)

**CORS error:** Update FRONTEND_URL after frontend deployment

---

**Status:** ⏳ Ready to Deploy

**Next:** Go to https://dashboard.render.com and follow the steps!
