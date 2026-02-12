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
      required: true
    },
    captureTimestamp: {
      type: Date,
      required: true
    },
    format: {
      type: String,
      required: true,
      enum: ['image/jpeg', 'image/png']
    },
    size: {
      type: Number, // bytes
      required: true
    },
    source: {
      type: String,
      required: true,
      enum: ['camera', 'gallery']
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
        validator: function(coords) {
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
