const mongoose = require('mongoose');

const emergencyAlertSchema = new mongoose.Schema({
  alertNumber: {
    type: String,
    required: true,
    unique: true
  },
  qrToken: {
    type: String,
    required: true,
    ref: 'QRCode'
  },
  location: {
    lat: {
      type: Number,
      required: true,
      min: -90,
      max: 90
    },
    lng: {
      type: Number,
      required: true,
      min: -180,
      max: 180
    },
    address: {
      type: String
    }
  },
  status: {
    type: String,
    required: true,
    enum: ['active', 'dispatched', 'resolved'],
    default: 'active'
  },
  incidentReportId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'IncidentReport',
    index: true
  },
  timestamp: {
    type: Date,
    default: Date.now
  },
  dispatchedAt: {
    type: Date
  },
  resolvedAt: {
    type: Date
  },
  resolvedBy: {
    type: String
  },
  responseTime: {
    type: Number // in minutes
  },
  notes: {
    type: String
  },
  smsDeliveryStatus: {
    sent: {
      type: Number,
      default: 0
    },
    failed: {
      type: Number,
      default: 0
    }
  }
}, {
  timestamps: true
});

// Index on alertNumber for uniqueness and query performance
emergencyAlertSchema.index({ alertNumber: 1 }, { unique: true });

// Index on qrToken for query performance
emergencyAlertSchema.index({ qrToken: 1 });

// Index on status for filtering active alerts
emergencyAlertSchema.index({ status: 1 });

// Index on timestamp for sorting (descending)
emergencyAlertSchema.index({ timestamp: -1 });

// Static method to generate next alert number
emergencyAlertSchema.statics.generateAlertNumber = async function() {
  // Find the latest alert by alertNumber
  const latestAlert = await this.findOne()
    .sort({ alertNumber: -1 })
    .select('alertNumber')
    .lean();
  
  if (!latestAlert) {
    // First alert
    return 'A001';
  }
  
  // Extract the numeric part from the alert number (e.g., 'A001' -> 1)
  const currentNumber = parseInt(latestAlert.alertNumber.substring(1), 10);
  const nextNumber = currentNumber + 1;
  
  // Format with leading zeros (e.g., 1 -> 'A001', 10 -> 'A010', 100 -> 'A100')
  return 'A' + nextNumber.toString().padStart(3, '0');
};

const EmergencyAlert = mongoose.model('EmergencyAlert', emergencyAlertSchema);

module.exports = EmergencyAlert;
