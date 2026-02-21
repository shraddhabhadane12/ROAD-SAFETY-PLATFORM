const express = require('express');
const router = express.Router();
const { authenticateJWT } = require('../middleware/auth');
const MedicalProfile = require('../models/MedicalProfile');

// Validation helper functions
const validateBloodType = (bloodType) => {
  const validTypes = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];
  return validTypes.includes(bloodType);
};

const validatePhone = (phone) => {
  const phoneRegex = /^[0-9]{10}$/;
  return phoneRegex.test(phone);
};

const validateEmergencyContacts = (contacts) => {
  if (!Array.isArray(contacts)) {
    return { valid: false, message: 'Emergency contacts must be an array' };
  }

  if (contacts.length < 1) {
    return { valid: false, message: 'At least one emergency contact is required' };
  }

  if (contacts.length > 5) {
    return { valid: false, message: 'Maximum 5 emergency contacts allowed' };
  }

  for (let i = 0; i < contacts.length; i++) {
    const contact = contacts[i];

    if (!contact.name || !contact.name.trim()) {
      return { valid: false, message: `Emergency contact ${i + 1}: name is required` };
    }

    if (!contact.phone) {
      return { valid: false, message: `Emergency contact ${i + 1}: phone is required` };
    }

    if (!validatePhone(contact.phone)) {
      return { valid: false, message: `Emergency contact ${i + 1}: phone must be exactly 10 digits` };
    }

    if (!contact.relationship || !contact.relationship.trim()) {
      return { valid: false, message: `Emergency contact ${i + 1}: relationship is required` };
    }
  }

  return { valid: true };
};

// GET /api/profile (JWT protected)
router.get('/', authenticateJWT, async (req, res) => {
  try {
    const userId = req.user.id;

    // Find profile by userId
    const profile = await MedicalProfile.findOne({ userId });

    if (!profile) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'PROFILE_NOT_FOUND',
          message: 'Medical profile not found for this user'
        }
      });
    }

    // Return profile data
    res.status(200).json({
      success: true,
      profile: {
        id: profile._id,
        userId: profile.userId,
        bloodType: profile.bloodType,
        allergies: profile.allergies,
        medications: profile.medications,
        conditions: profile.conditions,
        emergencyContacts: profile.emergencyContacts,
        createdAt: profile.createdAt,
        updatedAt: profile.updatedAt
      }
    });
  } catch (error) {
    const timestamp = new Date().toISOString();
    console.error(`[${timestamp}] Profile fetch error:`, {
      error: error.message,
      stack: error.stack,
      userId: req.user?.id,
      context: 'GET /api/profile'
    });

    res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'An error occurred while fetching the medical profile'
      }
    });
  }
});

// POST /api/profile/create (JWT protected)
router.post('/create', authenticateJWT, async (req, res) => {
  try {
    const { bloodType, allergies, medications, conditions, emergencyContacts, profilePhoto } = req.body;
    const userId = req.user.id;
    console.log('Profile Create Request Body Keys:', Object.keys(req.body));
    console.log('Profile Photo Present:', !!req.body.profilePhoto, 'Length:', req.body.profilePhoto ? req.body.profilePhoto.length : 0);

    // Validate required fields
    if (!bloodType) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Blood type is required'
        }
      });
    }

    if (!emergencyContacts) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Emergency contacts are required'
        }
      });
    }

    // Validate blood type
    if (!validateBloodType(bloodType)) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_BLOOD_TYPE',
          message: 'Blood type must be one of: A+, A-, B+, B-, O+, O-, AB+, AB-'
        }
      });
    }

    // Validate emergency contacts
    const contactValidation = validateEmergencyContacts(emergencyContacts);
    if (!contactValidation.valid) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_EMERGENCY_CONTACTS',
          message: contactValidation.message
        }
      });
    }

    // Check if profile already exists for this user
    const existingProfile = await MedicalProfile.findOne({ userId });
    if (existingProfile) {
      return res.status(409).json({
        success: false,
        error: {
          code: 'PROFILE_EXISTS',
          message: 'Medical profile already exists for this user'
        }
      });
    }

    // Create medical profile
    const profile = new MedicalProfile({
      userId,
      bloodType,
      allergies: allergies || [],
      medications: medications || [],
      conditions: conditions || [],
      emergencyContacts,
      profilePhoto: profilePhoto || null
    });

    await profile.save();

    // Return success response
    res.status(201).json({
      success: true,
      profile: {
        id: profile._id,
        userId: profile.userId,
        bloodType: profile.bloodType,
        allergies: profile.allergies,
        medications: profile.medications,
        conditions: profile.conditions,
        emergencyContacts: profile.emergencyContacts,
        createdAt: profile.createdAt,
        updatedAt: profile.updatedAt
      }
    });
  } catch (error) {
    const timestamp = new Date().toISOString();
    console.error(`[${timestamp}] Profile creation error:`, {
      error: error.message,
      stack: error.stack,
      errorName: error.name,
      userId: req.user?.id,
      context: 'POST /api/profile/create'
    });

    // Handle Mongoose validation errors
    if (error.name === 'ValidationError') {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: error.message
        }
      });
    }

    res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'An error occurred while creating the medical profile'
      }
    });
  }
});

// PATCH /api/profile/update (JWT protected)
router.patch('/update', authenticateJWT, async (req, res) => {
  try {
    const { bloodType, allergies, medications, conditions, emergencyContacts, profilePhoto } = req.body;
    const userId = req.user.id;

    // Find existing profile by userId
    const existingProfile = await MedicalProfile.findOne({ userId });
    if (!existingProfile) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'PROFILE_NOT_FOUND',
          message: 'Medical profile not found for this user'
        }
      });
    }

    // Validate blood type if provided
    if (bloodType && !validateBloodType(bloodType)) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_BLOOD_TYPE',
          message: 'Blood type must be one of: A+, A-, B+, B-, O+, O-, AB+, AB-'
        }
      });
    }

    // Validate emergency contacts if provided
    if (emergencyContacts) {
      const contactValidation = validateEmergencyContacts(emergencyContacts);
      if (!contactValidation.valid) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_EMERGENCY_CONTACTS',
            message: contactValidation.message
          }
        });
      }
    }

    // Update profile fields
    if (bloodType !== undefined) existingProfile.bloodType = bloodType;
    if (allergies !== undefined) existingProfile.allergies = allergies;
    if (medications !== undefined) existingProfile.medications = medications;
    if (conditions !== undefined) existingProfile.conditions = conditions;
    if (emergencyContacts !== undefined) existingProfile.emergencyContacts = emergencyContacts;
    if (profilePhoto !== undefined) existingProfile.profilePhoto = profilePhoto;

    // Save updated profile
    await existingProfile.save();

    // Return success response
    res.status(200).json({
      success: true,
      profile: {
        id: existingProfile._id,
        userId: existingProfile.userId,
        bloodType: existingProfile.bloodType,
        allergies: existingProfile.allergies,
        medications: existingProfile.medications,
        conditions: existingProfile.conditions,
        emergencyContacts: existingProfile.emergencyContacts,
        profilePhoto: existingProfile.profilePhoto,
        createdAt: existingProfile.createdAt,
        updatedAt: existingProfile.updatedAt
      }
    });
  } catch (error) {
    const timestamp = new Date().toISOString();
    console.error(`[${timestamp}] Profile update error:`, {
      error: error.message,
      stack: error.stack,
      errorName: error.name,
      userId: req.user?.id,
      context: 'PATCH /api/profile/update'
    });

    // Handle Mongoose validation errors
    if (error.name === 'ValidationError') {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: error.message
        }
      });
    }

    res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'An error occurred while updating the medical profile'
      }
    });
  }
});

module.exports = router;
