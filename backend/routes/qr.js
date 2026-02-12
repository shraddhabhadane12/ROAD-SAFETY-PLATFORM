const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const QRCode = require('qrcode');
const { authenticateJWT } = require('../middleware/auth');
const QRCodeModel = require('../models/QRCode');
const User = require('../models/User');
const MedicalProfile = require('../models/MedicalProfile');

// POST /api/qr/generate - Generate QR code (JWT protected)
router.post('/generate', authenticateJWT, async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Generate random 32-character token
    let token;
    let tokenExists = true;
    let attempts = 0;
    const maxAttempts = 5;
    
    // Check for token collision and retry if exists
    while (tokenExists && attempts < maxAttempts) {
      token = crypto.randomBytes(16).toString('hex'); // 32 characters
      const existingToken = await QRCodeModel.findOne({ token });
      tokenExists = !!existingToken;
      attempts++;
    }
    
    if (tokenExists) {
      return res.status(500).json({
        success: false,
        error: {
          code: 'TOKEN_GENERATION_FAILED',
          message: 'Failed to generate unique token after multiple attempts'
        }
      });
    }
    
    // Encode URL with token
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const emergencyUrl = `${frontendUrl}/emergency/${token}`;
    
    // Generate QR code PNG image (400x400px) with optimized settings
    const qrImageUrl = await QRCode.toDataURL(emergencyUrl, {
      width: 400,
      margin: 1, // Reduced margin for smaller file size
      errorCorrectionLevel: 'M', // Medium error correction (balance between size and reliability)
      type: 'image/png',
      quality: 0.92, // Slightly reduced quality for smaller file size
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      }
    });
    
    // Store QRCode record
    const qrCodeRecord = new QRCodeModel({
      token,
      userId,
      qrImageUrl,
      isActive: true
    });
    
    await qrCodeRecord.save();
    
    // Return token and qrImageUrl
    res.status(201).json({
      success: true,
      qrToken: token,
      qrImageUrl
    });
    
  } catch (error) {
    const timestamp = new Date().toISOString();
    console.error(`[${timestamp}] QR generation error:`, {
      error: error.message,
      stack: error.stack,
      userId: req.user?.id,
      context: 'POST /api/qr/generate'
    });
    res.status(500).json({
      success: false,
      error: {
        code: 'QR_GENERATION_ERROR',
        message: 'Failed to generate QR code'
      }
    });
  }
});

// GET /api/qr/emergency/:token - Get emergency information (public)
router.get('/emergency/:token', async (req, res) => {
  try {
    const { token } = req.params;
    
    // Find QRCode by token
    const qrCode = await QRCodeModel.findOne({ token });
    
    // Return 404 if token not found
    if (!qrCode) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'INVALID_TOKEN',
          message: 'QR code token not found'
        }
      });
    }
    
    // Populate userId to get user name
    const user = await User.findById(qrCode.userId);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'USER_NOT_FOUND',
          message: 'User associated with QR code not found'
        }
      });
    }
    
    // Find MedicalProfile by userId
    const medicalProfile = await MedicalProfile.findOne({ userId: qrCode.userId });
    
    if (!medicalProfile) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'PROFILE_NOT_FOUND',
          message: 'Medical profile not found'
        }
      });
    }
    
    // Return victim info and emergency contacts
    res.status(200).json({
      success: true,
      victim: {
        name: user.name,
        bloodType: medicalProfile.bloodType,
        allergies: medicalProfile.allergies,
        medications: medicalProfile.medications,
        conditions: medicalProfile.conditions
      },
      emergencyContacts: medicalProfile.emergencyContacts.map(contact => ({
        name: contact.name,
        phone: contact.phone,
        relationship: contact.relationship
      })),
      qrToken: token
    });
    
  } catch (error) {
    const timestamp = new Date().toISOString();
    console.error(`[${timestamp}] Emergency info retrieval error:`, {
      error: error.message,
      stack: error.stack,
      token: req.params.token,
      context: 'GET /api/qr/emergency/:token'
    });
    res.status(500).json({
      success: false,
      error: {
        code: 'EMERGENCY_INFO_ERROR',
        message: 'Failed to retrieve emergency information'
      }
    });
  }
});

module.exports = router;
