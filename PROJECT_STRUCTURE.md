# EmergencyQR Project Structure

## Overview
This document describes the complete project structure for the EmergencyQR system.

## Directory Structure

```
emergencyqr/
├── backend/                      # Backend API Server
│   ├── config/                   # Configuration files
│   │   └── db.js                 # MongoDB connection setup
│   ├── test/                     # Backend tests
│   │   └── setup.test.js         # Setup verification tests
│   ├── .env                      # Environment variables (not in git)
│   ├── .env.example              # Environment variables template
│   ├── .gitignore                # Git ignore rules
│   ├── package.json              # Backend dependencies
│   └── server.js                 # Main Express server
│
├── frontend/                     # Frontend React Application
│   ├── src/                      # Source files
│   │   ├── test/                 # Frontend tests
│   │   │   └── setup.js          # Test setup configuration
│   │   ├── utils/                # Utility functions
│   │   │   └── api.js            # Axios API configuration
│   │   ├── App.jsx               # Main App component
│   │   ├── App.test.jsx          # App component tests
│   │   ├── main.jsx              # React entry point
│   │   └── index.css             # Global styles with Tailwind
│   ├── .env                      # Environment variables (not in git)
│   ├── .env.example              # Environment variables template
│   ├── .gitignore                # Git ignore rules
│   ├── index.html                # HTML entry point
│   ├── package.json              # Frontend dependencies
│   ├── postcss.config.js         # PostCSS configuration
│   ├── tailwind.config.js        # TailwindCSS configuration
│   ├── vite.config.js            # Vite build configuration
│   └── vitest.config.js          # Vitest test configuration
│
├── .kiro/                        # Kiro spec files
│   └── specs/
│       └── emergency-qr/
│           ├── design.md         # Design document
│           ├── requirements.md   # Requirements document
│           └── tasks.md          # Implementation tasks
│
├── README.md                     # Project documentation
└── PROJECT_STRUCTURE.md          # This file
```

## Backend Structure

### Dependencies Installed
- **express**: Web framework for Node.js
- **mongoose**: MongoDB ODM
- **jsonwebtoken**: JWT authentication
- **bcrypt**: Password hashing
- **twilio**: SMS notifications
- **qrcode**: QR code generation
- **cors**: Cross-origin resource sharing
- **dotenv**: Environment variable management

### Dev Dependencies
- **nodemon**: Auto-restart server on changes
- **jest**: Testing framework
- **supertest**: HTTP testing
- **fast-check**: Property-based testing

### Configuration
- **CORS**: Configured to allow requests from frontend (localhost:5173)
- **MongoDB**: Connection setup with error handling
- **Environment Variables**: Validation on startup
- **Error Handling**: Global error middleware

## Frontend Structure

### Dependencies Installed
- **react**: UI library
- **react-dom**: React DOM rendering
- **react-router-dom**: Client-side routing
- **axios**: HTTP client
- **react-toastify**: Toast notifications

### Dev Dependencies
- **vite**: Build tool and dev server
- **tailwindcss**: Utility-first CSS framework
- **postcss**: CSS processing
- **autoprefixer**: CSS vendor prefixing
- **vitest**: Testing framework
- **@testing-library/react**: React testing utilities
- **@testing-library/jest-dom**: DOM matchers
- **fast-check**: Property-based testing

### Configuration
- **Vite**: Fast development server on port 5173
- **TailwindCSS**: Custom theme with primary color #DC2626
- **Axios**: Interceptors for JWT and 401 handling
- **React Router**: Ready for route configuration
- **Toast Notifications**: Configured with 5-second display

## Environment Variables

### Backend (.env)
```
MONGODB_URI=mongodb+srv://...
JWT_SECRET=your-secret-key
TWILIO_ACCOUNT_SID=your-sid
TWILIO_AUTH_TOKEN=your-token
TWILIO_PHONE_NUMBER=+1234567890
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173
```

### Frontend (.env)
```
VITE_API_URL=http://localhost:5000
VITE_GOOGLE_MAPS_API_KEY=your-api-key
```

## Development Workflow

### Starting the Backend
```bash
cd backend
npm run dev
```
Server runs on http://localhost:5000

### Starting the Frontend
```bash
cd frontend
npm run dev
```
App runs on http://localhost:5173

### Running Tests

Backend:
```bash
cd backend
npm test
```

Frontend:
```bash
cd frontend
npm test
```

## Next Steps

The project structure is now complete. The next tasks will implement:
1. User authentication backend (Task 2)
2. Medical profile backend (Task 3)
3. QR code generation backend (Task 4)
4. Emergency information retrieval (Task 6)
5. Emergency alert system (Task 7)
6. Authority authentication (Task 8)
7. Authority dashboard (Task 9)
8. Frontend components (Tasks 11-16)
9. Deployment (Task 19)

## Verification

✅ Backend dependencies installed
✅ Frontend dependencies installed
✅ Environment variable templates created
✅ CORS configured
✅ MongoDB connection setup
✅ Axios API client configured
✅ TailwindCSS configured
✅ React Router configured
✅ Toast notifications configured
✅ Basic tests passing
