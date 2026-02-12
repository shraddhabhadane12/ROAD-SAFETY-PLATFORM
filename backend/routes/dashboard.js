const express = require('express');
const router = express.Router();
const { authenticateAuthority } = require('../middleware/auth');
const EmergencyAlert = require('../models/EmergencyAlert');
const QRCode = require('../models/QRCode');
const User = require('../models/User');
const MedicalProfile = require('../models/MedicalProfile');
const IncidentReport = require('../models/IncidentReport');
const { decryptData } = require('../services/incidentReport');

// GET /api/dashboard/alerts - Get all active and dispatched alerts (authority JWT protected)
router.get('/alerts', authenticateAuthority, async (req, res) => {
  try {
    // Query EmergencyAlert with status "active" or "dispatched"
    const alerts = await EmergencyAlert.find({
      status: { $in: ['active', 'dispatched'] }
    }).sort({ timestamp: -1 }); // Sort by timestamp descending

    // Populate qrToken to get user and medical profile
    const populatedAlerts = await Promise.all(
      alerts.map(async (alert) => {
        // Find QRCode by token
        const qrCode = await QRCode.findOne({ token: alert.qrToken });
        
        if (!qrCode) {
          return null; // Skip if QR code not found
        }

        // Find User by userId
        const user = await User.findById(qrCode.userId).select('name');
        
        if (!user) {
          return null; // Skip if user not found
        }

        // Find MedicalProfile by userId
        const medicalProfile = await MedicalProfile.findOne({ userId: qrCode.userId });
        
        if (!medicalProfile) {
          return null; // Skip if medical profile not found
        }

        // Find IncidentReport if linked
        let incidentReport = null;
        if (alert.incidentReportId) {
          incidentReport = await IncidentReport.findById(alert.incidentReportId);
        }

        // Build alert object
        const alertData = {
          id: alert._id.toString(),
          alertNumber: alert.alertNumber,
          location: {
            lat: alert.location.lat,
            lng: alert.location.lng
          },
          timestamp: alert.timestamp,
          status: alert.status,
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
          }))
        };

        // Add incident report photo data if available
        if (incidentReport && incidentReport.photo) {
          // Decrypt the photo data before sending to frontend
          const decryptedImageData = decryptData(incidentReport.photo.imageData);
          
          console.log(`Photo data for alert ${alert.alertNumber}:`, {
            hasPhoto: !!incidentReport.photo,
            hasImageData: !!incidentReport.photo.imageData,
            imageDataLength: incidentReport.photo.imageData?.length || 0,
            decryptedLength: decryptedImageData?.length || 0,
            photoSize: incidentReport.photo.size,
            format: incidentReport.photo.format
          });
          
          alertData.incidentReport = {
            id: incidentReport._id.toString(),
            photo: {
              imageData: decryptedImageData,
              captureTimestamp: incidentReport.photo.captureTimestamp,
              format: incidentReport.photo.format,
              size: incidentReport.photo.size
            },
            location: {
              coordinates: incidentReport.location.coordinates,
              accuracy: incidentReport.location.accuracy
            }
          };
        } else {
          console.log(`No photo data for alert ${alert.alertNumber}`);
        }

        return alertData;
      })
    );

    // Filter out null values (alerts with missing data)
    const validAlerts = populatedAlerts.filter(alert => alert !== null);

    return res.status(200).json({
      success: true,
      alerts: validAlerts
    });
  } catch (error) {
    const timestamp = new Date().toISOString();
    console.error(`[${timestamp}] Error fetching dashboard alerts:`, {
      error: error.message,
      stack: error.stack,
      userId: req.user?.id,
      context: 'GET /api/dashboard/alerts'
    });
    return res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch alerts'
      }
    });
  }
});

// PATCH /api/dashboard/alerts/:id/dispatch - Dispatch an alert (authority JWT protected)
router.patch('/alerts/:id/dispatch', authenticateAuthority, async (req, res) => {
  try {
    const { id } = req.params;

    // Find alert by ID
    const alert = await EmergencyAlert.findById(id);

    if (!alert) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'ALERT_NOT_FOUND',
          message: 'Alert not found'
        }
      });
    }

    // Prevent status changes from "resolved" back to "dispatched" (Requirement 9.4)
    if (alert.status === 'resolved') {
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_STATUS_TRANSITION',
          message: 'Cannot change status of a resolved alert'
        }
      });
    }

    // Update status to "dispatched"
    alert.status = 'dispatched';
    
    // Set dispatchedAt timestamp
    alert.dispatchedAt = new Date();

    // Save the updated alert
    await alert.save();

    // Return updated alert
    return res.status(200).json({
      success: true,
      alert: {
        id: alert._id.toString(),
        alertNumber: alert.alertNumber,
        qrToken: alert.qrToken,
        location: {
          lat: alert.location.lat,
          lng: alert.location.lng
        },
        status: alert.status,
        timestamp: alert.timestamp,
        dispatchedAt: alert.dispatchedAt,
        resolvedAt: alert.resolvedAt || null,
        smsDeliveryStatus: alert.smsDeliveryStatus
      }
    });
  } catch (error) {
    const timestamp = new Date().toISOString();
    console.error(`[${timestamp}] Error dispatching alert:`, {
      error: error.message,
      stack: error.stack,
      alertId: req.params.id,
      userId: req.user?.id,
      context: 'PATCH /api/dashboard/alerts/:id/dispatch'
    });
    return res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to dispatch alert'
      }
    });
  }
});

// PATCH /api/dashboard/alerts/:id/resolve - Resolve an alert (authority JWT protected)
router.patch('/alerts/:id/resolve', authenticateAuthority, async (req, res) => {
  try {
    const { id } = req.params;

    // Find alert by ID
    const alert = await EmergencyAlert.findById(id);

    if (!alert) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'ALERT_NOT_FOUND',
          message: 'Alert not found'
        }
      });
    }

    // Update status to "resolved"
    alert.status = 'resolved';
    
    // Set resolvedAt timestamp
    alert.resolvedAt = new Date();

    // Save the updated alert
    await alert.save();

    // Return updated alert
    return res.status(200).json({
      success: true,
      alert: {
        id: alert._id.toString(),
        alertNumber: alert.alertNumber,
        qrToken: alert.qrToken,
        location: {
          lat: alert.location.lat,
          lng: alert.location.lng
        },
        status: alert.status,
        timestamp: alert.timestamp,
        dispatchedAt: alert.dispatchedAt || null,
        resolvedAt: alert.resolvedAt,
        smsDeliveryStatus: alert.smsDeliveryStatus
      }
    });
  } catch (error) {
    const timestamp = new Date().toISOString();
    console.error(`[${timestamp}] Error resolving alert:`, {
      error: error.message,
      stack: error.stack,
      alertId: req.params.id,
      userId: req.user?.id,
      context: 'PATCH /api/dashboard/alerts/:id/resolve'
    });
    return res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to resolve alert'
      }
    });
  }
});

module.exports = router;
