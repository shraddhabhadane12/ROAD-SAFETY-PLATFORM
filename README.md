# ROAD_SAFETY_PLATFORM-AISSMS-HACKATHON-PROTOTYPE

A QR code-based emergency medical information system designed to save lives during road accidents in India.

## 🚨 Emergency Response Platform

This platform provides:
- **QR Code Medical Profiles**: Instant access to medical information during emergencies
- **Photo Capture**: Document accident scenes with GPS location
- **Authority Dashboard**: Real-time emergency alert monitoring
- **First Aid Chatbot**: 120+ FAQs for immediate first aid guidance
- **SMS Notifications**: Automatic alerts to emergency contacts

## Project Structure

```
emergencyqr/
├── backend/          # Express.js API server
│   ├── config/       # Configuration files (database, etc.)
│   ├── routes/       # API routes
│   ├── models/       # MongoDB models
│   ├── services/     # Business logic
│   ├── middleware/   # Authentication & validation
│   ├── test/         # Test suites
│   ├── server.js     # Main server file
│   └── package.json  # Backend dependencies
├── frontend/         # React frontend application
│   ├── src/
│   │   ├── components/  # React components
│   │   ├── pages/       # Page components
│   │   ├── utils/       # Utility functions
│   │   └── data/        # FAQ database
│   ├── index.html    # HTML entry point
│   └── package.json  # Frontend dependencies
└── README.md         # This file
```

## Features

### 1. QR Code Medical Profiles
- Users create medical profiles with emergency information
- Generate unique QR codes for helmets/vehicles
- Instant access to medical data during emergencies

### 2. Emergency Photo Capture
- Capture accident scene photos with GPS location
- Automatic encryption for privacy
- Photo validation (minimum 1KB, valid format)
- Metadata tracking (timestamp, GPS coordinates)

### 3. Authority Dashboard
- Real-time emergency alert monitoring
- Interactive map with alert markers
- Photo display with metadata
- Alert status management

### 4. First Aid Chatbot
- 120+ essential first aid FAQs
- Smart keyword matching
- Category-based organization
- Related questions suggestions

## Technology Stack

### Backend
- Node.js with Express
- MongoDB with Mongoose
- JWT for authentication
- bcrypt for password hashing
- Twilio for SMS notifications
- qrcode for QR code generation
- Crypto for photo encryption

### Frontend
- React 18
- Vite (build tool)
- TailwindCSS (styling)
- React Router (navigation)
- Axios (API calls)
- Leaflet (maps)
- React-Toastify (notifications)

## Setup Instructions

### Prerequisites

- Node.js 18+ installed
- MongoDB Atlas account (free tier)
- Twilio account (optional, for SMS)

### Backend Setup

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file:
   ```bash
   copy .env.example .env
   ```

4. Update the `.env` file with your credentials:
   - MongoDB Atlas connection string
   - JWT secret key
   - Encryption key
   - Twilio credentials (optional)

5. Start the server:
   ```bash
   npm start
   ```

The backend API will run on `http://localhost:5000`

### Frontend Setup

1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file:
   ```bash
   copy .env.example .env
   ```

4. Update the `.env` file with your backend API URL

5. Start the development server:
   ```bash
   npm run dev
   ```

The frontend will run on `http://localhost:5173`

## Environment Variables

### Backend (.env)
```
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
ENCRYPTION_KEY=your_32_byte_encryption_key
TWILIO_ACCOUNT_SID=your_twilio_sid (optional)
TWILIO_AUTH_TOKEN=your_twilio_token (optional)
TWILIO_PHONE_NUMBER=your_twilio_number (optional)
PORT=5000
FRONTEND_URL=http://localhost:5173
```

### Frontend (.env)
```
VITE_API_URL=http://localhost:5000
```

## Testing

### Backend Tests
```bash
cd backend
npm test
```

### Frontend Tests
```bash
cd frontend
npm test
```

## Key Features Implemented

✅ User authentication and authorization
✅ Medical profile management
✅ QR code generation and scanning
✅ Emergency alert system
✅ Photo capture with GPS
✅ Photo encryption/decryption
✅ Authority dashboard with map
✅ First aid chatbot with 120+ FAQs
✅ SMS notifications
✅ Comprehensive test coverage
✅ Property-based testing

## Security Features

- JWT-based authentication
- Password hashing with bcrypt
- Photo encryption at rest
- Input validation and sanitization
- CORS protection
- Environment variable validation

## Development

- Backend runs on port 5000
- Frontend runs on port 5173
- CORS is configured for local development
- Hot reload enabled for both frontend and backend

## Documentation

- `PHOTO_TESTING_GUIDE.md` - Photo feature testing instructions
- `ENVIRONMENT_SETUP.md` - Detailed environment setup
- `MONGODB_ATLAS_SETUP.md` - MongoDB Atlas configuration
- `DEPLOY_NOW.md` - Deployment instructions

## License

MIT

## Hackathon

Built for AISSMS Hackathon - Road Safety Platform Prototype
