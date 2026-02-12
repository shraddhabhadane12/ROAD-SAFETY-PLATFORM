# Environment Variables Setup Guide

This guide explains how to configure environment variables for the EmergencyQR application.

## Overview

The EmergencyQR system requires environment variables for both the backend and frontend applications. These variables configure database connections, API keys, and other sensitive credentials.

## Backend Environment Variables

### Location
`backend/.env`

### Setup Instructions

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Copy the example file:
   ```bash
   copy .env.example .env
   ```

3. Edit `.env` and fill in your actual values

### Required Variables

| Variable | Description | How to Get |
|----------|-------------|------------|
| `MONGODB_URI` | MongoDB connection string | Get from [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) after creating a cluster |
| `JWT_SECRET` | Secret key for JWT tokens | Generate with: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `TWILIO_ACCOUNT_SID` | Twilio Account SID | Get from [Twilio Console](https://www.twilio.com/console) |
| `TWILIO_AUTH_TOKEN` | Twilio Auth Token | Get from [Twilio Console](https://www.twilio.com/console) |
| `TWILIO_PHONE_NUMBER` | Twilio phone number | Get from [Twilio Console](https://www.twilio.com/console/phone-numbers) (format: +1234567890) |

### Optional Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port number | 5000 |
| `NODE_ENV` | Environment mode | development |
| `FRONTEND_URL` | Frontend URL for CORS | http://localhost:5173 |

### Example Configuration

```env
MONGODB_URI=mongodb+srv://myuser:mypassword@cluster0.mongodb.net/emergencyqr?retryWrites=true&w=majority
JWT_SECRET=your_jwt_secret_key_here
TWILIO_ACCOUNT_SID=your_twilio_account_sid_here
TWILIO_AUTH_TOKEN=your_twilio_auth_token_here
TWILIO_PHONE_NUMBER=+1234567890
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173
```

## Frontend Environment Variables

### Location
`frontend/.env`

### Setup Instructions

1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```

2. Copy the example file:
   ```bash
   copy .env.example .env
   ```

3. Edit `.env` and fill in your actual values

### Required Variables

| Variable | Description | How to Get |
|----------|-------------|------------|
| `VITE_API_URL` | Backend API URL | Use `http://localhost:5000` for development, or your deployed backend URL for production |

### Optional Variables

| Variable | Description | Impact if Missing |
|----------|-------------|-------------------|
| `VITE_GOOGLE_MAPS_API_KEY` | Google Maps API key | Authority dashboard map will not load. Get from [Google Cloud Console](https://console.cloud.google.com/) |

### Example Configuration

**Development:**
```env
VITE_API_URL=http://localhost:5000
VITE_GOOGLE_MAPS_API_KEY=AIzaSyABC123def456GHI789jkl012MNO345pqr
```

**Production:**
```env
VITE_API_URL=https://your-backend.onrender.com
VITE_GOOGLE_MAPS_API_KEY=AIzaSyABC123def456GHI789jkl012MNO345pqr
```

## Validation

Both applications validate environment variables on startup:

### Backend Validation
- The backend server will **exit with an error** if any required variables are missing
- Error messages will list all missing variables
- Check the console output for details

### Frontend Validation
- The frontend will **display an error page** if required variables are missing
- Optional variables (like Google Maps API key) will show warnings in the console
- The app will still start but some features may not work

## Getting API Keys

### MongoDB Atlas (Free Tier)

1. Sign up at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Create a new cluster (M0 Free tier)
3. Create a database user with read/write permissions
4. Add your IP address to the network access list (or allow all: 0.0.0.0/0 for demo)
5. Get the connection string from "Connect" → "Connect your application"
6. Replace `<username>`, `<password>`, and `<database>` in the connection string

### Twilio (Free Trial)

1. Sign up at [Twilio](https://www.twilio.com/try-twilio)
2. Get your Account SID and Auth Token from the [Console Dashboard](https://www.twilio.com/console)
3. Get a phone number from [Phone Numbers](https://www.twilio.com/console/phone-numbers)
4. Note: Free trial accounts can only send SMS to verified numbers

### Google Maps API

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the following APIs:
   - Maps JavaScript API
   - Geocoding API
4. Create credentials (API Key)
5. Restrict the API key to your domain (optional but recommended)

## Troubleshooting

### Backend won't start
- Check that all required variables are set in `backend/.env`
- Verify MongoDB connection string is correct
- Ensure Twilio credentials are valid
- Check console output for specific error messages

### Frontend shows configuration error
- Check that `VITE_API_URL` is set in `frontend/.env`
- Verify the backend URL is correct and accessible
- Check browser console for detailed error messages

### Authority dashboard map not loading
- Check that `VITE_GOOGLE_MAPS_API_KEY` is set in `frontend/.env`
- Verify the API key is valid and has the required APIs enabled
- Check browser console for Google Maps API errors

### SMS not sending
- Verify Twilio credentials are correct
- Check that the phone number is in E.164 format (+1234567890)
- For trial accounts, ensure recipient numbers are verified
- Check backend logs for Twilio API errors

## Security Best Practices

1. **Never commit `.env` files to version control**
   - Both `.env` files are in `.gitignore`
   - Only commit `.env.example` files

2. **Use strong JWT secrets in production**
   - Generate random secrets using crypto
   - Never use default or simple values

3. **Restrict API keys**
   - Limit Google Maps API key to your domain
   - Use MongoDB network access lists
   - Rotate credentials regularly

4. **Use environment-specific values**
   - Different credentials for development, staging, and production
   - Never use production credentials in development

## Deployment

When deploying to production platforms (Vercel, Render, etc.):

1. **Vercel (Frontend)**
   - Add environment variables in Project Settings → Environment Variables
   - Set `VITE_API_URL` to your production backend URL
   - Set `VITE_GOOGLE_MAPS_API_KEY` to your Google Maps API key

2. **Render (Backend)**
   - Add environment variables in Dashboard → Environment
   - Set all required backend variables
   - Set `NODE_ENV=production`
   - Set `FRONTEND_URL` to your Vercel deployment URL

## Support

If you encounter issues with environment configuration:
1. Check this guide for setup instructions
2. Verify all required variables are set
3. Check console output for specific error messages
4. Refer to `.env.example` files for format examples
