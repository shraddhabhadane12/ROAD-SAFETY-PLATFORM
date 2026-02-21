const express = require('express');
const router = express.Router();
const { authenticateAuthority } = require('../middleware/auth');
const EmergencyAlert = require('../models/EmergencyAlert');
const QRCode = require('../models/QRCode');
const User = require('../models/User');
const MedicalProfile = require('../models/MedicalProfile');
const IncidentReport = require('../models/IncidentReport');
const { decryptData } = require('../services/incidentReport');

// Dashboard routes for authority users - includes all-alerts endpoint for tab view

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
          _id: alert._id.toString(),
          alertNumber: alert.alertNumber,
          location: {
            lat: alert.location.lat,
            lng: alert.location.lng
          },
          timestamp: alert.timestamp,
          status: alert.status,
          incidentReportId: alert.incidentReportId ? alert.incidentReportId.toString() : null,
          victim: {
            name: user.name,
            bloodType: medicalProfile.bloodType,
            allergies: medicalProfile.allergies,
            medications: medicalProfile.medications,
            conditions: medicalProfile.conditions,
            profilePhoto: medicalProfile.profilePhoto || null
          },
          emergencyContacts: medicalProfile.emergencyContacts.map(contact => ({
            name: contact.name,
            phone: contact.phone,
            relationship: contact.relationship
          }))
        };

        // Add incident report data if available (photo and voice are independent)
        if (incidentReport) {
          alertData.incidentReport = {
            id: incidentReport._id.toString(),
            location: {
              coordinates: incidentReport.location?.coordinates,
              accuracy: incidentReport.location?.accuracy
            },
            severity: incidentReport.severity || {
              level: 'unknown',
              confidence: 0
            },
            injuredCount: incidentReport.injuredCount || 0
          };

          // Add photo data if available
          if (incidentReport.photo && incidentReport.photo.imageData) {
            const decryptedImageData = decryptData(incidentReport.photo.imageData);
            alertData.incidentReport.photo = {
              imageData: decryptedImageData,
              captureTimestamp: incidentReport.photo.captureTimestamp,
              format: incidentReport.photo.format,
              size: incidentReport.photo.size
            };
          }

          // Add voice note data if available
          if (incidentReport.voiceNote && incidentReport.voiceNote.audioData) {
            const decryptedAudioData = decryptData(incidentReport.voiceNote.audioData);
            alertData.incidentReport.voiceNote = {
              audioData: decryptedAudioData,
              duration: incidentReport.voiceNote.duration,
              format: incidentReport.voiceNote.format || 'audio/webm',
              size: incidentReport.voiceNote.size,
              recordTimestamp: incidentReport.voiceNote.recordTimestamp
            };
          }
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

// GET /api/dashboard/all-alerts - Get ALL alerts including resolved (authority JWT protected)
router.get('/all-alerts', authenticateAuthority, async (req, res) => {
  try {
    // Query ALL EmergencyAlerts regardless of status
    const alerts = await EmergencyAlert.find({}).sort({ timestamp: -1 }); // Sort by timestamp descending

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
          _id: alert._id.toString(),
          alertNumber: alert.alertNumber,
          location: {
            lat: alert.location.lat,
            lng: alert.location.lng
          },
          timestamp: alert.timestamp,
          status: alert.status,
          dispatchedAt: alert.dispatchedAt,
          resolvedAt: alert.resolvedAt,
          incidentReportId: alert.incidentReportId ? alert.incidentReportId.toString() : null,
          victim: {
            name: user.name,
            bloodType: medicalProfile.bloodType,
            allergies: medicalProfile.allergies,
            medications: medicalProfile.medications,
            conditions: medicalProfile.conditions,
            profilePhoto: medicalProfile.profilePhoto || null
          },
          emergencyContacts: medicalProfile.emergencyContacts.map(contact => ({
            name: contact.name,
            phone: contact.phone,
            relationship: contact.relationship
          }))
        };

        // Add incident report data if available (photo and voice are independent)
        if (incidentReport) {
          alertData.incidentReport = {
            id: incidentReport._id.toString(),
            location: {
              coordinates: incidentReport.location?.coordinates,
              accuracy: incidentReport.location?.accuracy
            },
            severity: incidentReport.severity || {
              level: 'unknown',
              confidence: 0
            },
            injuredCount: incidentReport.injuredCount || 0
          };

          // Add photo data if available
          if (incidentReport.photo && incidentReport.photo.imageData) {
            const decryptedImageData = decryptData(incidentReport.photo.imageData);
            alertData.incidentReport.photo = {
              imageData: decryptedImageData,
              captureTimestamp: incidentReport.photo.captureTimestamp,
              format: incidentReport.photo.format,
              size: incidentReport.photo.size
            };
          }

          // Add voice note data if available
          if (incidentReport.voiceNote && incidentReport.voiceNote.audioData) {
            const decryptedAudioData = decryptData(incidentReport.voiceNote.audioData);
            alertData.incidentReport.voiceNote = {
              audioData: decryptedAudioData,
              duration: incidentReport.voiceNote.duration,
              format: incidentReport.voiceNote.format || 'audio/webm',
              size: incidentReport.voiceNote.size,
              recordTimestamp: incidentReport.voiceNote.recordTimestamp
            };
          }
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
    console.error(`[${timestamp}] Error fetching all alerts:`, {
      error: error.message,
      stack: error.stack,
      userId: req.user?.id,
      context: 'GET /api/dashboard/all-alerts'
    });
    return res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch all alerts'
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

    // 🔴 Real-time: Notify all authority dashboards
    const { getIO } = require('../utils/socket');
    const io = getIO();
    if (io) {
      io.to('authority-room').emit('alert-updated', {
        alertNumber: alert.alertNumber,
        status: 'dispatched',
        timestamp: new Date().toISOString()
      });
    }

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

    // 🔴 Real-time: Notify all authority dashboards
    const { getIO } = require('../utils/socket');
    const io = getIO();
    if (io) {
      io.to('authority-room').emit('alert-updated', {
        alertNumber: alert.alertNumber,
        status: 'resolved',
        timestamp: new Date().toISOString()
      });
    }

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
