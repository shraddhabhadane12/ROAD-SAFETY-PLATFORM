const mongoose = require('mongoose');

const medicalProfileSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  bloodType: {
    type: String,
    required: true,
    enum: ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-']
  },
  profilePhoto: {
    type: String, // Base64 encoded image
    required: false
  },
  allergies: {
    type: [String],
    default: []
  },
  medications: {
    type: [String],
    default: []
  },
  conditions: {
    type: [String],
    default: []
  },
  emergencyContacts: {
    type: [{
      name: {
        type: String,
        required: true
      },
      phone: {
        type: String,
        required: true,
        match: /^[0-9]{10}$/
      },
      countryCode: {
        type: String,
        default: '+91',
        match: /^\+[0-9]{1,4}$/
      },
      relationship: {
        type: String,
        required: true
      }
    }],
    validate: {
      validator: function (contacts) {
        return contacts.length >= 1 && contacts.length <= 5;
      },
      message: 'Emergency contacts must have at least 1 and at most 5 contacts'
    }
  }
}, {
  timestamps: true
});

// Index on userId for uniqueness and query performance
medicalProfileSchema.index({ userId: 1 }, { unique: true });

const MedicalProfile = mongoose.model('MedicalProfile', medicalProfileSchema);

module.exports = MedicalProfile;
