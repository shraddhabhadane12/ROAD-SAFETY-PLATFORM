const mongoose = require('mongoose');

const qrCodeSchema = new mongoose.Schema({
  token: {
    type: String,
    required: true,
    unique: true,
    length: 32
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  qrImageUrl: {
    type: String,
    required: true
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Index on token for uniqueness and query performance
qrCodeSchema.index({ token: 1 }, { unique: true });

// Index on userId for query performance
qrCodeSchema.index({ userId: 1 });

const QRCode = mongoose.model('QRCode', qrCodeSchema);

module.exports = QRCode;
