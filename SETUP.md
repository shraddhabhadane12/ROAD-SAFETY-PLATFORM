# Setup Guide

## Prerequisites

- Node.js (v16 or higher)
- MongoDB (local or Atlas)
- Python 3.8+ (for ML service)
- Twilio Account (for SMS notifications)
- Google Maps API Key

## Installation Steps

### 1. Clone the Repository

```bash
git clone <your-repo-url>
cd ROAD_SAFETY_PLATFORM-AISSMS-HACKATHON-PROTOTYPE
```

### 2. Backend Setup

```bash
cd backend
npm install

# Copy environment file
cp .env.example .env

# Edit .env with your credentials
# - MongoDB URI
# - JWT Secret
# - Twilio credentials
# - etc.
```

**Generate Encryption Key:**
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 3. Frontend Setup

```bash
cd ../frontend
npm install

# Copy environment file
cp .env.example .env

# Edit .env with your API URL and Google Maps key
```

### 4. ML Service Setup (Optional)

```bash
cd ../ml-service
pip install -r requirements.txt

# The ML service runs on port 5001
```

### 5. Database Setup

**Option A: Local MongoDB**
- Install MongoDB from https://www.mongodb.com/try/download/community
- Start MongoDB service
- Database will be created automatically

**Option B: MongoDB Atlas (Cloud)**
1. Go to https://www.mongodb.com/cloud/atlas
2. Create a free account and cluster
3. Get connection string
4. Update `MONGODB_URI` in backend/.env

### 6. Create Authority Account

```bash
cd backend
node create-authority.js
```

This creates an authority account with:
- Email: authority@resq.com
- Password: authority123

## Running the Application

### Start Backend
```bash
cd backend
npm start
# Runs on http://localhost:5000
```

### Start Frontend
```bash
cd frontend
npm run dev
# Runs on http://localhost:5173
```

### Start ML Service (Optional)
```bash
cd ml-service
python app.py
# Runs on http://localhost:5001
```

## Environment Variables

### Backend (.env)
- `MONGODB_URI` - MongoDB connection string
- `JWT_SECRET` - Secret key for JWT tokens
- `ENCRYPTION_KEY` - 32-byte hex key for data encryption
- `TWILIO_*` - Twilio SMS credentials
- `PORT` - Server port (default: 5000)
- `FRONTEND_URL` - Frontend URL for CORS

### Frontend (.env)
- `VITE_API_URL` - Backend API URL
- `VITE_GOOGLE_MAPS_API_KEY` - Google Maps API key

## Troubleshooting

### MongoDB Connection Issues
- Ensure MongoDB is running
- Check connection string format
- Verify network access in Atlas

### Port Already in Use
```bash
# Windows
netstat -ano | findstr :5000
taskkill /PID <PID> /F

# Linux/Mac
lsof -ti:5000 | xargs kill -9
```

### QR Code Not Displaying
- Clear browser cache
- Check browser console for errors
- Verify backend is running

## Testing

### Test User Registration
1. Go to http://localhost:5173/register
2. Create an account
3. Fill medical profile
4. Generate QR code

### Test Emergency Flow
1. Scan QR code or visit emergency URL
2. View medical information
3. Trigger emergency alert
4. Check authority dashboard

## Production Deployment

1. Update environment variables for production
2. Build frontend: `npm run build`
3. Use process manager (PM2) for backend
4. Set up reverse proxy (Nginx)
5. Enable HTTPS
6. Configure production database

## Support

For issues or questions, please open an issue on GitHub.
