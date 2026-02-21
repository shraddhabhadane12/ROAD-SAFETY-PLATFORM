const mongoose = require('mongoose');

const incidentReportSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  qrCodeId: {
    type: String,
    required: true,
    index: true
  },
  photo: {
    imageData: {
      type: String, // Base64 encoded image
      required: false
    },
    captureTimestamp: {
      type: Date,
      required: false
    },
    format: {
      type: String,
      required: false,
      enum: ['image/jpeg', 'image/png']
    },
    size: {
      type: Number, // bytes
      required: false
    },
    source: {
      type: String,
      required: false,
      enum: ['camera', 'gallery']
    }
  },
  voiceNote: {
    audioData: {
      type: String, // Base64 encoded audio
      required: false
    },
    recordTimestamp: {
      type: Date,
      required: false
    },
    duration: {
      type: Number, // seconds
      required: false
    },
    format: {
      type: String,
      required: false,
      enum: ['audio/webm', 'audio/mp4', 'audio/mpeg']
    },
    size: {
      type: Number, // bytes
      required: false
    }
  },
  location: {
    type: {
      type: String,
      enum: ['Point'],
      required: true,
      default: 'Point'
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      required: true,
      validate: {
        validator: function (coords) {
          return coords.length === 2 &&
            coords[0] >= -180 && coords[0] <= 180 && // longitude
            coords[1] >= -90 && coords[1] <= 90;     // latitude
        },
        message: 'Invalid coordinates: longitude must be between -180 and 180, latitude between -90 and 90'
      }
    },
    accuracy: {
      type: Number, // meters
      required: true
    }
  },
  vehicleProfile: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MedicalProfile',
    required: true
  },
  status: {
    type: String,
    required: true,
    enum: ['pending', 'sent', 'failed', 'retry'],
    default: 'pending'
  },
  alertNumber: {
    type: String,
    index: true
  },
  injuredCount: {
    type: Number,
    default: 0
  },
  notifications: {
    authorities: {
      sent: {
        type: Boolean,
        default: false
      },
      sentAt: {
        type: Date
      },
      error: {
        type: String
      }
    },
    contacts: [{
      contactId: {
        type: mongoose.Schema.Types.ObjectId
      },
      contactName: {
        type: String
      },
      sent: {
        type: Boolean,
        default: false
      },
      sentAt: {
        type: Date
      },
      error: {
        type: String
      }
    }]
  },
  severity: {
    level: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical', 'unknown'],
      default: 'unknown'
    },
    confidence: {
      type: Number,
      min: 0,
      max: 1,
      default: 0
    },
    detectedClass: {
      type: String
    },
    boundingBox: {
      x: Number,
      y: Number,
      width: Number,
      height: Number
    },
    analyzedAt: {
      type: Date
    },
    source: {
      type: String,
      default: 'roboflow'
    },
    modelVersion: {
      type: String
    },
    error: {
      type: String
    }
  },
  pdfPath: {
    type: String
  }
}, {
  timestamps: true
});

// Geospatial index for location queries
incidentReportSchema.index({ location: '2dsphere' });

// Index for querying by user
incidentReportSchema.index({ userId: 1, createdAt: -1 });

// Index for querying by status
incidentReportSchema.index({ status: 1 });

// Index for querying by QR code
incidentReportSchema.index({ qrCodeId: 1 });

const IncidentReport = mongoose.model('IncidentReport', incidentReportSchema);

module.exports = IncidentReport;
