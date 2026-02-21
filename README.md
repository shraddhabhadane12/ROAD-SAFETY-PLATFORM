# 🚨 Road Safety Platform - AISSMS Hackathon

Emergency response platform with AI-powered accident severity detection, real-time incident reporting, and authority dashboard.

## ✨ Features

- 🚨 Emergency incident reporting with photo capture & GPS
- 🤖 AI severity detection (PyTorch ResNet-50)
- 🗺️ Real-time incident map with heatmaps
- 📱 SMS notifications via Twilio
- 🔐 Secure authentication & encrypted medical profiles
- 📊 Authority dashboard for incident management
- 🌐 Multi-language support (English, Hindi, Marathi)
- 🎤 Voice recording for incident details
- 🏥 Interactive first aid manual

## 🚀 Quick Start

### Prerequisites
- Node.js & npm
- Python 3.x
- MongoDB (local or Atlas)

### Installation

```bash
# Backend
cd backend && npm install

# Frontend
cd frontend && npm install

# ML Service
cd ml-service && pip install -r requirements.txt
```

### Configuration

**Backend** (`backend/.env`):
```env
MONGODB_URI=mongodb://localhost:27017/emergencyqr
JWT_SECRET=your-secret-key
TWILIO_ACCOUNT_SID=your-twilio-sid
TWILIO_AUTH_TOKEN=your-twilio-token
ML_SERVICE_URL=http://localhost:5001
```

**Frontend** (`frontend/.env`):
```env
VITE_API_URL=http://localhost:5000
```

### Start Services

**Automated:**
```bash
START-ALL-SERVICES.bat
```

**Manual:**
```bash
# Terminal 1
cd ml-service && python app.py

# Terminal 2
cd backend && npm start

# Terminal 3
cd frontend && npm run dev
```

### Access URLs
- Frontend: http://localhost:5173
- Backend: http://localhost:5000
- ML Service: http://localhost:5001

## 🤖 ML Model

**Architecture**: ResNet-50 (Transfer Learning)
- Pretrained on ImageNet
- 3 severity levels: minor, moderate, severe
- Model file: `ml-service/checkpoints/best_model.pkl` (90 MB)
- Source: [VineetC137/Road-Accident-Severity-Detection-Model](https://github.com/VineetC137/Road-Accident-Severity-Detection-Model)

## 🛠️ Tech Stack

**Frontend**: React, Vite, Tailwind CSS, Leaflet Maps, Socket.io
**Backend**: Node.js, Express, MongoDB, JWT, Twilio
**ML Service**: Python, Flask, PyTorch, TorchVision

## 📁 Project Structure

```
├── backend/              # Node.js API
├── frontend/             # React app
├── ml-service/           # PyTorch ML service
│   ├── checkpoints/      # Model files (90 MB)
│   ├── app.py           # Flask API
│   └── model_utils.py   # Model utilities
└── AISSMS FIRSTAID/     # First aid training modules
```

## 📊 API Endpoints

### ML Service
- `GET /health` - Health check
- `POST /analyze` - Analyze accident severity
- `POST /batch-analyze` - Batch analysis

### Backend
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/emergency/report` - Submit incident
- `GET /api/dashboard/alerts` - Get all alerts

## 🧪 Testing

```bash
# Backend
cd backend && npm test

# Frontend
cd frontend && npm test
```

## 🏗️ Building for Production

```bash
cd frontend && npm run build
```

## 🐛 Troubleshooting

**MongoDB not connected**: Start MongoDB or use MongoDB Atlas
**Port in use**: Change PORT in `.env` files
**ML Service error**: Check Python dependencies with `pip list`

See `SETUP-GUIDE.md` for detailed instructions.

## 🙏 Credits

- PyTorch & TorchVision for ML framework
- [VineetC137](https://github.com/VineetC137/Road-Accident-Severity-Detection-Model) for accident severity model
- Twilio for SMS services
- MongoDB Atlas for database
- OpenStreetMap for mapping

## 📄 License

MIT License - Educational/Research purposes

---

**AISSMS Hackathon Team**
