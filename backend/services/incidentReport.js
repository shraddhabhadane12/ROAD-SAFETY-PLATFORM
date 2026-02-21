/**
 * Incident Report Service
 * Handles creation and management of incident reports with photo and GPS data
 */

const crypto = require('crypto');
const IncidentReport = require('../models/IncidentReport');
const MedicalProfile = require('../models/MedicalProfile');
const EmergencyAlert = require('../models/EmergencyAlert');
const { notifyAuthorities, notifyContacts } = require('./notification');

// Encryption configuration
const ENCRYPTION_ALGORITHM = 'aes-256-cbc';
// Use environment variable or generate a key (in production, ENCRYPTION_KEY must be set)
const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY
  ? Buffer.from(process.env.ENCRYPTION_KEY, 'hex')
  : crypto.randomBytes(32); // 32 bytes for AES-256
const IV_LENGTH = 16; // AES block size

/**
 * Encrypts data using AES-256-CBC
 * @param {string} data - Data to encrypt
 * @returns {string} Encrypted data with IV prepended (format: iv:encryptedData)
 */
function encryptData(data) {
  if (!data) {
    return data;
  }

  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ENCRYPTION_ALGORITHM, ENCRYPTION_KEY, iv);

  let encrypted = cipher.update(data, 'utf8', 'hex');
  encrypted += cipher.final('hex');

  // Store IV with encrypted data (needed for decryption)
  return iv.toString('hex') + ':' + encrypted;
}

/**
 * Decrypts data encrypted with encryptData
 * @param {string} encryptedData - Encrypted data with IV (format: iv:encryptedData)
 * @returns {string} Decrypted data
 */
function decryptData(encryptedData) {
  if (!encryptedData) {
    return encryptedData;
  }

  // Find the first colon separator
  const colonIndex = encryptedData.indexOf(':');

  // If no colon found, data is not encrypted — return as-is
  if (colonIndex === -1) {
    return encryptedData;
  }

  const ivHex = encryptedData.substring(0, colonIndex);
  const encrypted = encryptedData.substring(colonIndex + 1);

  // Validate IV is exactly 32 hex characters (16 bytes for AES)
  // This prevents misidentifying base64 data URIs (e.g. "data:image/jpeg;base64,...") as encrypted data
  if (ivHex.length !== 32 || !/^[0-9a-fA-F]+$/.test(ivHex)) {
    return encryptedData;
  }

  try {
    const iv = Buffer.from(ivHex, 'hex');

    const decipher = crypto.createDecipheriv(ENCRYPTION_ALGORITHM, ENCRYPTION_KEY, iv);

    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');

    return decrypted;
  } catch (error) {
    // If decryption fails, return original data (might be unencrypted legacy data)
    console.warn('Failed to decrypt data, returning original:', error.message);
    return encryptedData;
  }
}

/**
 * Creates an incident report from photo and GPS data
 * @param {Object} reportData - Report data containing userId, photo, gps, qrCodeId
 * @param {string} reportData.userId - User ID creating the report
 * @param {Object} reportData.photo - CapturedPhoto object with imageData, timestamp, format, size, source
 * @param {Object} reportData.gps - GPSCoordinates object with latitude, longitude, accuracy
 * @param {string} reportData.qrCodeId - QR code identifier
 * @returns {Promise<Object>} Created incident report
 */
async function createReport(reportData) {
  const { userId, photo, gps, qrCodeId, voiceNote, severity } = reportData;

  // Validate required fields
  if (!userId) {
    throw new Error('User ID is required');
  }
  if (!gps) {
    throw new Error('GPS coordinates are required');
  }
  if (!qrCodeId) {
    throw new Error('QR code ID is required');
  }

  // Fetch user's vehicle/medical profile
  const vehicleProfile = await MedicalProfile.findOne({ userId });
  if (!vehicleProfile) {
    throw new Error('Vehicle profile not found for user');
  }

  // Encrypt photo data before storage (Requirement 4.3)
  let encryptedPhoto = null;
  if (photo && photo.imageData) {
    const encryptedImageData = encryptData(photo.imageData);
    encryptedPhoto = {
      imageData: encryptedImageData,
      captureTimestamp: new Date(photo.captureTimestamp),
      format: photo.format,
      size: photo.size,
      source: photo.source
    };
  }

  // Encrypt voice note data if provided
  let encryptedVoiceNote = null;
  if (voiceNote && voiceNote.audioData) {
    encryptedVoiceNote = {
      audioData: encryptData(voiceNote.audioData),
      recordTimestamp: voiceNote.recordTimestamp ? new Date(voiceNote.recordTimestamp) : new Date(),
      duration: voiceNote.duration || 0,
      format: voiceNote.format || 'audio/webm',
      size: voiceNote.size || 0
    };
  }

  // Create incident report with pending status
  const incidentReport = new IncidentReport({
    userId,
    qrCodeId,
    photo: encryptedPhoto,
    voiceNote: encryptedVoiceNote,
    location: {
      type: 'Point',
      coordinates: [gps.longitude, gps.latitude], // GeoJSON format: [longitude, latitude]
      accuracy: gps.accuracy
    },
    vehicleProfile: vehicleProfile._id,
    status: 'pending',
    severity: severity || {
      level: 'unknown',
      confidence: 0
    }, // Add ML severity analysis
    notifications: {
      authorities: {
        sent: false
      },
      contacts: []
    }
  });

  // Save to MongoDB
  const savedReport = await incidentReport.save();

  // Task 10.2: Create EmergencyAlert when photo report is created
  // Requirements 3.1, 3.2, 3.3, 3.4: Integrate photo report with alert creation
  try {
    // Generate unique alert number
    const alertNumber = await EmergencyAlert.generateAlertNumber();

    // Create EmergencyAlert record with photo report reference
    const emergencyAlert = new EmergencyAlert({
      alertNumber,
      qrToken: qrCodeId,
      location: {
        lat: gps.latitude,
        lng: gps.longitude
      },
      status: 'active',
      incidentReportId: savedReport._id // Link to incident report
    });

    await emergencyAlert.save();

    // Attach alert number to incident report
    savedReport.alertNumber = alertNumber;
    await savedReport.save();

    // Task 10.2: Trigger notifications to authorities and contacts
    // Requirements 3.3, 3.4: Distribute report to authorities and contacts
    try {
      // Notify authorities
      await notifyAuthorities(savedReport);

      // Notify emergency contacts
      if (vehicleProfile.emergencyContacts && vehicleProfile.emergencyContacts.length > 0) {
        await notifyContacts(savedReport, vehicleProfile.emergencyContacts);
      }
    } catch (notificationError) {
      // Log notification errors but don't fail the report creation
      console.error('Error sending notifications:', notificationError);
    }

  } catch (alertError) {
    // Log alert creation error but don't fail the report creation
    console.error('Error creating emergency alert:', alertError);
  }

  return savedReport;
}

/**
 * Attaches vehicle profile to an incident report
 * @param {Object} report - Incident report object
 * @param {string} userId - User ID to fetch profile for
 * @returns {Promise<Object>} Report with attached vehicle profile
 */
async function attachVehicleProfile(report, userId) {
  if (!report) {
    throw new Error('Report is required');
  }
  if (!userId) {
    throw new Error('User ID is required');
  }

  // Fetch vehicle/medical profile
  const vehicleProfile = await MedicalProfile.findOne({ userId });
  if (!vehicleProfile) {
    throw new Error('Vehicle profile not found for user');
  }

  // Attach profile reference
  report.vehicleProfile = vehicleProfile._id;

  // Save updated report
  if (report.save) {
    await report.save();
  }

  return report;
}

/**
 * Encrypts sensitive report data
 * @param {Object} report - Incident report object
 * @returns {Promise<Object>} Report with encrypted sensitive data
 */
async function encryptReportData(report) {
  if (!report) {
    throw new Error('Report is required');
  }

  // Create a copy to avoid mutating the original
  const encryptedReport = { ...report };

  // Encrypt photo image data (most sensitive field)
  if (report.photo && report.photo.imageData) {
    encryptedReport.photo = {
      ...report.photo,
      imageData: encryptData(report.photo.imageData)
    };
  }

  return encryptedReport;
}

/**
 * Decrypts sensitive report data
 * @param {Object} encryptedReport - Incident report with encrypted data
 * @returns {Promise<Object>} Report with decrypted data
 */
async function decryptReportData(encryptedReport) {
  if (!encryptedReport) {
    throw new Error('Encrypted report is required');
  }

  // Create a copy to avoid mutating the original
  const decryptedReport = { ...encryptedReport };

  // Decrypt photo image data
  if (encryptedReport.photo && encryptedReport.photo.imageData) {
    decryptedReport.photo = {
      ...encryptedReport.photo,
      imageData: decryptData(encryptedReport.photo.imageData)
    };
  }

  return decryptedReport;
}

module.exports = {
  createReport,
  attachVehicleProfile,
  encryptReportData,
  decryptReportData,
  encryptData,
  decryptData
};
