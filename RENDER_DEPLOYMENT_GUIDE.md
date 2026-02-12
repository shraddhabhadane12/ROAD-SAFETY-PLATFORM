# Render Backend Deployment Guide

## Prerequisites

Before deploying to Render, ensure you have:

1. ✅ A GitHub account with your code pushed to a repository
2. ✅ A Render account (sign up at https://render.com)
3. ✅ MongoDB Atlas connection string (from task 19.2)
4. ✅ Twilio credentials (Account SID, Auth Token, Phone Number)
5. ✅ A JWT secret key

## Step-by-Step Deployment Instructions

### Step 1: Create a New Web Service on Render

1. Go to https://dashboard.render.com
2. Click the **"New +"** button in the top right
3. Select **"Web Service"** from the dropdown menu

### Step 2: Connect to GitHub Repository

1. If this is your first time, click **"Connect GitHub"** and authorize Render
2. Once connected, you'll see a list of your repositories
3. Find your EmergencyQR repository and click **"Connect"**
4. If you don't see your repository, click **"Configure account"** to grant access

### Step 3: Configure the Web Service

Fill in the following settings:

**Basic Settings:**
- **Name**: `emergencyqr-backend` (or your preferred name)
- **Region**: Choose the closest region to your target users (e.g., Singapore for India)
- **Branch**: `main` (or your default branch)
- **Root Directory**: `backend` (important: this tells Render where the backend code is)
- **Runtime**: `Node`

**Build & Deploy Settings:**
- **Build Command**: `npm install`
- **Start Command**: `npm start`

**Instance Type:**
- Select **"Free"** (for hackathon/demo purposes)
- Note: Free tier may have cold starts (takes ~30 seconds to wake up after inactivity)

### Step 4: Configure Environment Variables

Click on **"Advanced"** or scroll down to **"Environment Variables"** section.

Add the following environment variables (click **"Add Environment Variable"** for each):

| Key | Value | Notes |
|-----|-------|-------|
| `MONGODB_URI` | `mongodb+srv://username:password@cluster.mongodb.net/emergencyqr?retryWrites=true&w=majority` | Replace with your actual MongoDB Atlas connection string |
| `JWT_SECRET` | Generate a secure random string | Use: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `TWILIO_ACCOUNT_SID` | Your Twilio Account SID | Starts with `AC...` |
| `TWILIO_AUTH_TOKEN` | Your Twilio Auth Token | Keep this secret! |
| `TWILIO_PHONE_NUMBER` | Your Twilio phone number | Format: `+1234567890` (E.164 format) |
| `NODE_ENV` | `production` | Sets the environment mode |
| `FRONTEND_URL` | `https://your-frontend-url.vercel.app` | Will be updated after frontend deployment (task 19.4) |

**Important Notes:**
- Click the **"eye"** icon to hide sensitive values (Auth Token, JWT Secret)
- Double-check all values for typos
- MongoDB URI should have the correct username, password, and database name

### Step 5: Deploy

1. Click **"Create Web Service"** at the bottom
2. Render will start building and deploying your application
3. You'll see the build logs in real-time
4. Wait for the deployment to complete (usually 2-5 minutes)

### Step 6: Verify Deployment

Once deployment is complete, you'll see a green **"Live"** status.

**Your backend URL will be:**
```
https://emergencyqr-backend.onrender.com
```
(Replace `emergencyqr-backend` with your actual service name)

**Test the deployment:**

1. **Health Check Test:**
   - Open your browser and go to: `https://your-backend-url.onrender.com/health`
   - You should see: `{"success":true,"message":"EmergencyQR API is running"}`

2. **API Test (using curl or Postman):**
   ```bash
   curl https://your-backend-url.onrender.com/health
   ```

3. **Test Registration Endpoint:**
   ```bash
   curl -X POST https://your-backend-url.onrender.com/api/auth/register \
     -H "Content-Type: application/json" \
     -d '{
       "name": "Test User",
       "email": "test@example.com",
       "phone": "1234567890",
       "password": "testpass123"
     }'
   ```
   
   You should receive a JWT token in the response.

### Step 7: Save Your Backend URL

**Copy your backend URL and save it!** You'll need it for:
- Frontend deployment (task 19.4)
- Testing the full application
- Demo preparation

**Example URL:**
```
https://emergencyqr-backend.onrender.com
```

## Troubleshooting

### Build Fails

**Error: "npm install failed"**
- Check that `package.json` is in the `backend` folder
- Verify the "Root Directory" is set to `backend`
- Check build logs for specific npm errors

**Error: "Module not found"**
- Ensure all dependencies are listed in `package.json`
- Try clearing the build cache (Settings → Clear build cache & deploy)

### Deployment Fails

**Error: "Missing environment variables"**
- Check that all required environment variables are set
- Verify no typos in variable names
- Check that values don't have extra spaces

**Error: "MongoDB connection failed"**
- Verify MongoDB Atlas connection string is correct
- Check that MongoDB Atlas allows connections from all IPs (0.0.0.0/0)
- Ensure database user has read/write permissions

**Error: "Application crashed"**
- Check the logs (click "Logs" tab in Render dashboard)
- Look for specific error messages
- Verify `npm start` command works locally

### Service is Slow

**Cold Starts (Free Tier):**
- Free tier services spin down after 15 minutes of inactivity
- First request after inactivity takes ~30 seconds to wake up
- Subsequent requests are fast
- For production, upgrade to paid tier for always-on service

### CORS Errors

**Error: "CORS policy blocked"**
- Update `FRONTEND_URL` environment variable with your actual frontend URL
- Redeploy the service after updating environment variables
- Check that frontend is using the correct backend URL

## Post-Deployment Checklist

- [ ] Backend URL is accessible and returns health check response
- [ ] Registration endpoint works (test with curl/Postman)
- [ ] MongoDB connection is successful (check logs)
- [ ] Environment variables are all set correctly
- [ ] Backend URL is saved for frontend deployment
- [ ] Test at least one API endpoint to confirm functionality

## Next Steps

After successful backend deployment:

1. **Update Frontend Configuration** (Task 19.4):
   - Set `VITE_API_URL` to your Render backend URL
   - Deploy frontend to Vercel

2. **Update CORS Settings**:
   - After frontend deployment, update `FRONTEND_URL` in Render
   - Redeploy backend to apply CORS changes

3. **End-to-End Testing**:
   - Test complete user flow from frontend to backend
   - Verify SMS delivery works
   - Test QR code generation and scanning

## Render Dashboard Features

**Useful Features:**
- **Logs**: Real-time application logs (click "Logs" tab)
- **Metrics**: CPU, memory, and request metrics
- **Shell**: Access to a shell in your running container
- **Manual Deploy**: Trigger a new deployment manually
- **Auto-Deploy**: Automatically deploy on Git push (enabled by default)

## Cost Information

**Free Tier Limits:**
- 750 hours/month of runtime (enough for 24/7 operation)
- Spins down after 15 minutes of inactivity
- 512 MB RAM
- Shared CPU
- No credit card required

**Paid Tier Benefits:**
- Always-on (no cold starts)
- More RAM and CPU
- Better performance
- Starting at $7/month

## Support

If you encounter issues:
- Check Render documentation: https://render.com/docs
- Check Render status page: https://status.render.com
- Contact Render support: https://render.com/support

---

**Deployment Status:** ⏳ Pending Manual Steps

**Backend URL:** _To be filled after deployment_

**Deployed By:** _Your Name_

**Deployment Date:** _Date_
