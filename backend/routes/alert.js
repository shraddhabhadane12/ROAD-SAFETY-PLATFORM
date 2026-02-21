const express = require('express');
const router = express.Router();
const QRCode = require('../models/QRCode');
const MedicalProfile = require('../models/MedicalProfile');
const EmergencyAlert = require('../models/EmergencyAlert');
const { sendBulkSMS } = require('../services/sms');

/**
 * @route   POST /api/alert/trigger
 * @desc    Trigger emergency alert and send SMS to emergency contacts
 * @access  Public
 */
router.post('/trigger', async (req, res) => {
  try {
    const { qrToken, location } = req.body;

    // Validate required fields
    if (!qrToken || !location) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'MISSING_FIELDS',
          message: 'QR token and location are required'
        }
      });
    }

    // Validate location coordinates
    if (!location.lat || !location.lng) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_LOCATION',
          message: 'Location must include lat and lng coordinates'
        }
      });
    }

    // Validate coordinate ranges
    if (location.lat < -90 || location.lat > 90) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_LATITUDE',
          message: 'Latitude must be between -90 and 90'
        }
      });
    }

    if (location.lng < -180 || location.lng > 180) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_LONGITUDE',
          message: 'Longitude must be between -180 and 180'
        }
      });
    }

    // Find QRCode and populate user
    const qrCode = await QRCode.findOne({ token: qrToken }).populate('userId');

    if (!qrCode) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'INVALID_QR_TOKEN',
          message: 'QR token not found'
        }
      });
    }

    // Find medical profile for the user
    const medicalProfile = await MedicalProfile.findOne({ userId: qrCode.userId._id });

    if (!medicalProfile) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'PROFILE_NOT_FOUND',
          message: 'Medical profile not found for this user'
        }
      });
    }

    // Generate unique alert number
    const alertNumber = await EmergencyAlert.generateAlertNumber();

    // Create EmergencyAlert record
    const emergencyAlert = new EmergencyAlert({
      alertNumber,
      qrToken,
      location: {
        lat: location.lat,
        lng: location.lng
      },
      status: 'active'
    });

    // Format SMS message
    const victimName = qrCode.userId.name;
    const googleMapsLink = `https://www.google.com/maps?q=${location.lat},${location.lng}`;
    const timestamp = new Date().toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      dateStyle: 'medium',
      timeStyle: 'short'
    });

    const smsMessage = `🚨 EMERGENCY ALERT 🚨\n\n${victimName} needs immediate help!\n\nLocation: ${googleMapsLink}\n\nTime: ${timestamp}\nAlert #: ${alertNumber}\n\nPlease respond immediately.`;

    // Prepare recipients list
    const recipients = medicalProfile.emergencyContacts.map(contact => ({
      phone: `${contact.countryCode || '+91'}${contact.phone}`, // Use stored country code or default to +91
      name: contact.name
    }));

    // Send SMS to all emergency contacts
    const smsResults = await sendBulkSMS(recipients, smsMessage);

    // Update alert with SMS delivery status
    emergencyAlert.smsDeliveryStatus = {
      sent: smsResults.sent,
      failed: smsResults.failed
    };

    // Save the alert
    await emergencyAlert.save();

    // 🔴 Real-time: Notify authority dashboard instantly
    const { getIO } = require('../utils/socket');
    const io = getIO();
    if (io) {
      io.to('authority-room').emit('new-alert', {
        alertNumber,
        location: { lat: location.lat, lng: location.lng },
        severity: 'unknown',
        timestamp: new Date().toISOString(),
        injuredCount: 0
      });
    }

    // Return success response
    res.status(201).json({
      success: true,
      alertNumber,
      smsStatus: {
        sent: smsResults.sent,
        failed: smsResults.failed
      }
    });

  } catch (error) {
    const timestamp = new Date().toISOString();
    console.error(`[${timestamp}] Error triggering emergency alert:`, {
      error: error.message,
      stack: error.stack,
      qrToken: req.body.qrToken,
      location: req.body.location,
      context: 'POST /api/alert/trigger'
    });
    res.status(500).json({
      success: false,
      error: {
        code: 'ALERT_TRIGGER_FAILED',
        message: 'Failed to trigger emergency alert'
      }
    });
  }
});

/**
 * @route   GET /api/alert/statistics
 * @desc    Get alert statistics
 * @access  Public
 */
router.get('/statistics', async (req, res) => {
  try {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const thisWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    // Get counts
    const [
      totalAlerts,
      activeAlerts,
      dispatchedAlerts,
      resolvedAlerts,
      todayAlerts,
      weekAlerts,
      monthAlerts
    ] = await Promise.all([
      EmergencyAlert.countDocuments(),
      EmergencyAlert.countDocuments({ status: 'active' }),
      EmergencyAlert.countDocuments({ status: 'dispatched' }),
      EmergencyAlert.countDocuments({ status: 'resolved' }),
      EmergencyAlert.countDocuments({ timestamp: { $gte: today } }),
      EmergencyAlert.countDocuments({ timestamp: { $gte: thisWeek } }),
      EmergencyAlert.countDocuments({ timestamp: { $gte: thisMonth } })
    ]);

    // Calculate average response time
    const resolvedAlertsWithTime = await EmergencyAlert.find({
      status: 'resolved',
      responseTime: { $exists: true }
    }).select('responseTime');

    const avgResponseTime = resolvedAlertsWithTime.length > 0
      ? Math.round(resolvedAlertsWithTime.reduce((sum, alert) => sum + alert.responseTime, 0) / resolvedAlertsWithTime.length)
      : 0;

    res.json({
      success: true,
      statistics: {
        total: totalAlerts,
        active: activeAlerts,
        dispatched: dispatchedAlerts,
        resolved: resolvedAlerts,
        today: todayAlerts,
        thisWeek: weekAlerts,
        thisMonth: monthAlerts,
        avgResponseTime: avgResponseTime
      }
    });

  } catch (error) {
    console.error('Error fetching statistics:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'STATISTICS_FETCH_FAILED',
        message: 'Failed to fetch statistics'
      }
    });
  }
});

/**
 * @route   PATCH /api/alert/:alertNumber/status
 * @desc    Update alert status (dispatch/resolve)
 * @access  Protected (Authority)
 */
router.patch('/:alertNumber/status', async (req, res) => {
  try {
    const { alertNumber } = req.params;
    const { status, notes, resolvedBy } = req.body;

    // Validate status
    if (!['dispatched', 'resolved'].includes(status)) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_STATUS',
          message: 'Status must be either "dispatched" or "resolved"'
        }
      });
    }

    // Find the alert
    const alert = await EmergencyAlert.findOne({ alertNumber });

    if (!alert) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'ALERT_NOT_FOUND',
          message: 'Alert not found'
        }
      });
    }

    // Update status
    alert.status = status;

    if (status === 'dispatched' && !alert.dispatchedAt) {
      alert.dispatchedAt = new Date();
    }

    if (status === 'resolved') {
      alert.resolvedAt = new Date();
      alert.resolvedBy = resolvedBy || 'Authority';

      // Calculate response time in minutes
      const responseTime = Math.round((alert.resolvedAt - alert.timestamp) / (1000 * 60));
      alert.responseTime = responseTime;
    }

    if (notes) {
      alert.notes = notes;
    }

    await alert.save();

    res.json({
      success: true,
      alert
    });

  } catch (error) {
    console.error('Error updating alert status:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'STATUS_UPDATE_FAILED',
        message: 'Failed to update alert status'
      }
    });
  }
});

module.exports = router;
