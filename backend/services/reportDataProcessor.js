/**
 * Report Data Processing Service
 * Handles decryption and transformation of incident report data
 */

const { decryptData } = require('./incidentReport');

/**
 * Safely decrypt sensitive report data
 * Creates a new object to avoid mutating the original Mongoose document
 * 
 * @param {Object} report - Mongoose report document or plain object
 * @returns {Object} New object with decrypted data
 */
function getDecryptedReportData(report) {
  // Convert Mongoose document to plain object if needed
  const reportData = report.toObject ? report.toObject() : { ...report };
  
  // Decrypt photo data if present
  if (reportData.photo?.imageData) {
    try {
      reportData.photo.imageData = decryptData(reportData.photo.imageData);
    } catch (error) {
      console.error('Failed to decrypt photo data:', {
        reportId: reportData._id,
        error: error.message
      });
      // Keep encrypted data or set to null based on requirements
      reportData.photo.imageData = null;
    }
  }
  
  // Decrypt voice note data if present
  if (reportData.voiceNote?.audioData) {
    try {
      reportData.voiceNote.audioData = decryptData(reportData.voiceNote.audioData);
    } catch (error) {
      console.error('Failed to decrypt voice note data:', {
        reportId: reportData._id,
        error: error.message
      });
      reportData.voiceNote.audioData = null;
    }
  }
  
  return reportData;
}

/**
 * Decrypt report data in-place (mutates the original object)
 * Use only when mutation is acceptable (e.g., temporary processing)
 * 
 * @param {Object} report - Report object to decrypt
 * @returns {Object} Same object with decrypted data
 */
function decryptReportDataInPlace(report) {
  if (report.photo?.imageData) {
    try {
      report.photo.imageData = decryptData(report.photo.imageData);
    } catch (error) {
      console.error('Failed to decrypt photo data:', error);
      report.photo.imageData = null;
    }
  }
  
  if (report.voiceNote?.audioData) {
    try {
      report.voiceNote.audioData = decryptData(report.voiceNote.audioData);
    } catch (error) {
      console.error('Failed to decrypt voice note data:', error);
      report.voiceNote.audioData = null;
    }
  }
  
  return report;
}

module.exports = {
  getDecryptedReportData,
  decryptReportDataInPlace
};
