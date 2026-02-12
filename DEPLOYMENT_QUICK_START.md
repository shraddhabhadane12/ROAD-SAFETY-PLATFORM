# Deployment Quick Start - EmergencyQR

## 🚀 Deploy in 30 Minutes

This is a condensed version of the complete deployment guide. For detailed instructions, see `COMPLETE_DEPLOYMENT_GUIDE.md`.

---

## Step 1: MongoDB Atlas (5 minutes)

1. Go to https://www.mongodb.com/cloud/atlas
2. Sign up → Create FREE cluster (M0)
3. Create database user: `emergencyqr-admin` with password
4. Network Access → Allow 0.0.0.0/0
5. Get connection string:
   ```
   mongodb+srv://emergencyqr-admin:PASSWORD@cluster0.xxxxx.mongodb.net/emergencyqr?retryWrites=true&w=majority
   ```
6. **SAVE THIS CONNECTION STRING**

---

## Step 2: Backend on Render (10 minutes)

1. Go to https://render.com
2. Sign up with GitHub
3. New + → Web Service
4. Connect repository: `ROAD_SAFETY_PLATFORM-AISSMS-HACKATHON-PROTOTYPE`
5. Configure:
   - Name: `emergencyqr-backend`
   - Root Directory: `backend`
   - Build: `npm install`
   - Start: `npm start`
   - Instance: **Free**

6. Add Environment Variables:
   ```
   MONGODB_URI=<your-mongodb-connection-string>
   JWT_SECRET=<run: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))">
   ENCRYPTION_KEY=<run: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))">
   EMERGENCY_AUTHORITY_PHONE=+919876543210
   PORT=5000
   NODE_ENV=production
   FRONTEND_URL=https://your-app.vercel.app
   ```

7. Click "Create Web Service"
8. Wait for deployment
9. **SAVE BACKEND URL**: `https://emergencyqr-backend.onrender.com`

---

## Step 3: Frontend on Vercel (10 minutes)

1. Go to https://vercel.com
2. Sign up with GitHub
3. Add New → Project
4. Import: `ROAD_SAFETY_PLATFORM-AISSMS-HACKATHON-PROTOTYPE`
5. Configure:
   - Framework: **Vite**
   - Root Directory: `frontend`
   - Build: `npm run build`
   - Output: `dist`

6. Add Environment Variables:
   ```
   VITE_API_URL=https://emergencyqr-backend.onrender.com
   ```
   (Select: Production, Preview, Development)

7. Click "Deploy"
8. Wait for build
9. **SAVE FRONTEND URL**: `https://your-app.vercel.app`

---

## Step 4: Connect Frontend & Backend (5 minutes)

1. Go to Render dashboard
2. Click your backend service
3. Environment tab
4. Update `FRONTEND_URL` to your Vercel URL
5. Save → Wait for redeploy

---

## Step 5: Test (5 minutes)

1. Open your Vercel URL
2. Register new user
3. Create medical profile
4. Generate QR code
5. Test emergency alert

✅ **DONE!** Your app is live!

---

## Quick Commands

### Generate Secrets
```bash
# JWT Secret
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# Encryption Key
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### Create Authority User
```bash
cd backend
node scripts/create-authority-user.js
```

### Test Local Build
```bash
# Backend
cd backend
npm install
npm start

# Frontend
cd frontend
npm install
npm run build
npm run preview
```

---

## Your Deployment URLs

Fill these in after deployment:

**Frontend (Vercel):**
```
https://_____________________.vercel.app
```

**Backend (Render):**
```
https://_____________________.onrender.com
```

**MongoDB Atlas:**
```
mongodb+srv://emergencyqr-admin:_______@cluster0._____.mongodb.net/emergencyqr
```

---

## Troubleshooting

### Backend won't start
- Check Render logs
- Verify MongoDB connection string
- Ensure all env vars are set

### Frontend shows blank page
- Check browser console (F12)
- Verify `VITE_API_URL` is correct
- Check Vercel build logs

### CORS errors
- Update `FRONTEND_URL` in Render
- Redeploy backend
- Clear browser cache

### MongoDB connection fails
- Check password (no special chars or URL encode)
- Verify IP whitelist: 0.0.0.0/0
- Test connection string format

---

## Free Tier Limits

| Service | Limit | Notes |
|---------|-------|-------|
| MongoDB Atlas | 512 MB | Enough for demo |
| Render | 750 hrs/month | Spins down after 15 min |
| Vercel | 100 GB bandwidth | More than enough |

**Cost: $0** ✅

---

## Demo Preparation

1. Wake up backend 2 minutes before demo (visit URL)
2. Have test accounts ready
3. Print QR codes
4. Test on mobile device
5. Check all features work

---

## Need Help?

See detailed guide: `COMPLETE_DEPLOYMENT_GUIDE.md`

---

**Deployment Time**: ~30 minutes  
**Difficulty**: Easy  
**Cost**: Free

Good luck! 🚀
