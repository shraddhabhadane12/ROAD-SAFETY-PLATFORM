const express = require('express');
const router = express.Router();
const { validatePhotoReport } = require('../services/photoValidation');
const { createReport, decryptData } = require('../services/incidentReport');
const IncidentReport = require('../models/IncidentReport');
const { authenticateJWT, authorizeReportAccess } = require('../middleware/auth');
const { enforceHTTPS, setSecurityHeaders } = require('../middleware/httpsEnforcement');

// Apply HTTPS enforcement and security headers to all photo report routes
router.use(enforceHTTPS);
router.use(setSecurityHeaders);

/**
 * @route   POST /api/emergency/photo-report
 * @desc    Create incident report with photo and GPS data
 * @access  Public (for emergency QR code scanning)
 */
router.post('/photo-report', async (req, res) => {
  try {
    const { qrCodeId, photo, gps } = req.body;

    // Debug logging
    console.log('Photo report request received:', {
      qrCodeId,
      hasPhoto: !!photo,
      hasGps: !!gps,
      photoKeys: photo ? Object.keys(photo) : [],
      photoSize: photo?.size,
      photoSizeType: typeof photo?.size,
      gpsKeys: gps ? Object.keys(gps) : []
    });

    // Validate required fields
    if (!qrCodeId) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'MISSING_QR_CODE_ID',
          message: 'QR code ID is required'
        }
      });
    }

    if (!photo) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'MISSING_PHOTO',
          message: 'Photo data is required'
        }
      });
    }

    if (!gps) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'MISSING_GPS',
          message: 'GPS coordinates are required'
        }
      });
    }

    // Look up the QR code to get the userId
    const QRCodeModel = require('../models/QRCode');
    const qrCode = await QRCodeModel.findOne({ token: qrCodeId });
    
    if (!qrCode) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'INVALID_QR_CODE',
          message: 'QR code not found'
        }
      });
    }
    
    // Extract userId from QR code
    const userId = qrCode.userId.toString();

    // Validate photo and GPS data using PhotoValidationService
    const validationResult = validatePhotoReport(photo, gps);
    
    if (!validationResult.isValid) {
      // Task 7.3: Log gallery image attempts
      // Requirements 1.3, 5.5: Log gallery image attempts for fraud detection
      const isGalleryImageAttempt = validationResult.errors.some(error => 
        error.includes('gallery') || error.includes('camera')
      );
      
      if (isGalleryImageAttempt) {
        const timestamp = new Date().toISOString();
        console.warn(`[${timestamp}] GALLERY IMAGE ATTEMPT DETECTED:`, {
          qrCodeId,
          userId: userId || 'unknown',
          photoSource: photo.source,
          validationErrors: validationResult.errors,
          timestamp,
          context: 'POST /api/emergency/photo-report',
          severity: 'SECURITY_WARNING'
        });
      }
      
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_FAILED',
          message: 'Photo or GPS validation failed',
          details: validationResult.errors
        }
      });
    }

    // Create incident report
    const reportData = {
      userId,
      photo,
      gps,
      qrCodeId
    };

    const incidentReport = await createReport(reportData);

    // Return success response with reportId and status
    res.status(201).json({
      success: true,
      reportId: incidentReport._id,
      alertNumber: incidentReport.alertNumber,
      status: incidentReport.status,
      message: 'Incident report created successfully'
    });

  } catch (error) {
    const timestamp = new Date().toISOString();
    console.error(`[${timestamp}] Error creating photo report:`, {
      error: error.message,
      stack: error.stack,
      qrCodeId: req.body.qrCodeId,
      context: 'POST /api/emergency/photo-report'
    });

    // Handle specific error cases
    if (error.message.includes('Vehicle profile not found')) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'PROFILE_NOT_FOUND',
          message: 'Vehicle profile not found for user'
        }
      });
    }

    res.status(500).json({
      success: false,
      error: {
        code: 'REPORT_CREATION_FAILED',
        message: 'Failed to create incident report'
      }
    });
  }
});

/**
 * @route   GET /api/emergency/report/:reportId
 * @desc    Get full incident report details
 * @access  Private (requires authentication, accessible by report owner, authorities, or emergency contacts)
 */
router.get('/report/:reportId', authenticateJWT, authorizeReportAccess, async (req, res) => {
  try {
    // Report is already fetched and authorized by authorizeReportAccess middleware
    const report = req.report;

    // Decrypt photo data before sending to authorized user
    const decryptedImageData = decryptData(report.photo.imageData);

    // Build response with full report data
    const reportData = {
      reportId: report._id,
      userId: report.userId,
      qrCodeId: report.qrCodeId,
      photo: {
        imageData: decryptedImageData,
        captureTimestamp: report.photo.captureTimestamp,
        format: report.photo.format,
        size: report.photo.size,
        source: report.photo.source
      },
      location: {
        type: report.location.type,
        coordinates: report.location.coordinates,
        accuracy: report.location.accuracy
      },
      vehicleProfile: report.vehicleProfile,
      status: report.status,
      notifications: report.notifications,
      createdAt: report.createdAt,
      updatedAt: report.updatedAt
    };

    res.status(200).json({
      success: true,
      report: reportData
    });

  } catch (error) {
    const timestamp = new Date().toISOString();
    console.error(`[${timestamp}] Error retrieving report:`, {
      error: error.message,
      stack: error.stack,
      reportId: req.params.reportId,
      context: 'GET /api/emergency/report/:reportId'
    });

    res.status(500).json({
      success: false,
      error: {
        code: 'REPORT_RETRIEVAL_FAILED',
        message: 'Failed to retrieve incident report'
      }
    });
  }
});

/**
 * @route   GET /api/emergency/report/:reportId/status
 * @desc    Get notification status for an incident report
 * @access  Public (for emergency report status checking after submission)
 */
router.get('/report/:reportId/status', async (req, res) => {
  try {
    const { reportId } = req.params;

    // Validate reportId format
    if (!reportId || !reportId.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_REPORT_ID',
          message: 'Invalid report ID format'
        }
      });
    }

    // Find the incident report
    const report = await IncidentReport.findById(reportId);

    if (!report) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'REPORT_NOT_FOUND',
          message: 'Incident report not found'
        }
      });
    }

    // Calculate notification statistics
    const totalContacts = report.notifications.contacts.length;
    const contactsNotified = report.notifications.contacts.filter(c => c.sent).length;

    // Build response with notification status
    const notificationStatus = {
      reportId: report._id,
      status: report.status,
      authoritiesNotified: report.notifications.authorities.sent,
      authoritiesNotifiedAt: report.notifications.authorities.sentAt || null,
      authoritiesError: report.notifications.authorities.error || null,
      contactsNotified,
      totalContacts,
      contacts: report.notifications.contacts.map(contact => ({
        contactId: contact.contactId,
        contactName: contact.contactName,
        sent: contact.sent,
        sentAt: contact.sentAt || null,
        error: contact.error || null
      })),
      createdAt: report.createdAt,
      updatedAt: report.updatedAt
    };

    res.status(200).json({
      success: true,
      notificationStatus
    });

  } catch (error) {
    const timestamp = new Date().toISOString();
    console.error(`[${timestamp}] Error retrieving report status:`, {
      error: error.message,
      stack: error.stack,
      reportId: req.params.reportId,
      context: 'GET /api/emergency/report/:reportId/status'
    });

    res.status(500).json({
      success: false,
      error: {
        code: 'STATUS_RETRIEVAL_FAILED',
        message: 'Failed to retrieve report status'
      }
    });
  }
});

/**
 * @route   POST /api/emergency/report/:reportId/retry
 * @desc    Manually trigger retry for failed notifications
 * @access  Private (requires authentication, only report owner can retry)
 */
router.post('/report/:reportId/retry', authenticateJWT, async (req, res) => {
  try {
    const { reportId } = req.params;

    // Validate reportId format
    if (!reportId || !reportId.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_REPORT_ID',
          message: 'Invalid report ID format'
        }
      });
    }

    // Find the incident report
    const report = await IncidentReport.findById(reportId);

    if (!report) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'REPORT_NOT_FOUND',
          message: 'Incident report not found'
        }
      });
    }

    // Authorization: Only report owner can retry notifications (not authorities or contacts)
    if (report.userId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: 'Access denied. Only the report owner can retry notifications'
        }
      });
    }

    const { notifyAuthorities, notifyContacts } = require('../services/notification');
    const MedicalProfile = require('../models/MedicalProfile');
    const retriedRecipients = [];
    const retryResults = [];

    // Retry authorities notification if it failed
    if (!report.notifications.authorities.sent) {
      console.log(`Retrying authorities notification for report ${reportId}`);
      const success = await notifyAuthorities(report);
      retriedRecipients.push('authorities');
      retryResults.push({
        recipient: 'authorities',
        success
      });
    }

    // Retry failed contact notifications
    const failedContacts = report.notifications.contacts.filter(c => !c.sent);
    
    if (failedContacts.length > 0) {
      // Get the medical profile to access emergency contacts
      const profile = await MedicalProfile.findById(report.vehicleProfile);
      
      if (profile && profile.emergencyContacts) {
        // Find the actual contact objects for failed notifications
        const contactsToRetry = failedContacts.map(fc => {
          return profile.emergencyContacts.find(ec => ec._id.toString() === fc.contactId.toString());
        }).filter(c => c !== undefined);
        
        if (contactsToRetry.length > 0) {
          console.log(`Retrying ${contactsToRetry.length} failed contact notifications for report ${reportId}`);
          const results = await notifyContacts(report, contactsToRetry);
          
          contactsToRetry.forEach((contact, index) => {
            retriedRecipients.push(contact._id.toString());
            retryResults.push({
              recipient: contact._id.toString(),
              recipientName: contact.name,
              success: results[index].success
            });
          });
        }
      }
    }

    // Fetch updated report to get latest status
    const updatedReport = await IncidentReport.findById(reportId);

    // Calculate updated notification statistics
    const totalContacts = updatedReport.notifications.contacts.length;
    const contactsNotified = updatedReport.notifications.contacts.filter(c => c.sent).length;

    // Build updated status response
    const updatedStatus = {
      reportId: updatedReport._id,
      status: updatedReport.status,
      authoritiesNotified: updatedReport.notifications.authorities.sent,
      authoritiesNotifiedAt: updatedReport.notifications.authorities.sentAt || null,
      authoritiesError: updatedReport.notifications.authorities.error || null,
      contactsNotified,
      totalContacts,
      contacts: updatedReport.notifications.contacts.map(contact => ({
        contactId: contact.contactId,
        contactName: contact.contactName,
        sent: contact.sent,
        sentAt: contact.sentAt || null,
        error: contact.error || null
      })),
      updatedAt: updatedReport.updatedAt
    };

    res.status(200).json({
      success: true,
      message: 'Retry completed',
      retriedRecipients,
      retryResults,
      updatedStatus
    });

  } catch (error) {
    const timestamp = new Date().toISOString();
    console.error(`[${timestamp}] Error retrying notifications:`, {
      error: error.message,
      stack: error.stack,
      reportId: req.params.reportId,
      context: 'POST /api/emergency/report/:reportId/retry'
    });

    res.status(500).json({
      success: false,
      error: {
        code: 'RETRY_FAILED',
        message: 'Failed to retry notifications'
      }
    });
  }
});

module.exports = router;
