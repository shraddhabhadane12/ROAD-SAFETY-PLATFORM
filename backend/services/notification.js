const IncidentReport = require('../models/IncidentReport');
const MedicalProfile = require('../models/MedicalProfile');
const { sendSMS, sendBulkSMS } = require('./sms');

/**
 * Sleep utility for retry delays
 * @param {number} ms - Milliseconds to sleep
 * @returns {Promise<void>}
 */
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Format incident report data for notification message
 * @param {Object} report - Incident report document
 * @param {Object} profile - Medical profile document
 * @returns {string} - Formatted message
 */
function formatReportMessage(report, profile) {
  const timestamp = new Date(report.photo.captureTimestamp).toLocaleString();
  const location = `${report.location.coordinates[1]}, ${report.location.coordinates[0]}`;
  
  let message = `EMERGENCY ALERT\n`;
  message += `Report ID: ${report._id}\n`;
  message += `Time: ${timestamp}\n`;
  message += `Location: ${location}\n`;
  message += `QR Code: ${report.qrCodeId}\n`;
  
  if (profile) {
    message += `Blood Type: ${profile.bloodType}\n`;
    if (profile.allergies && profile.allergies.length > 0) {
      message += `Allergies: ${profile.allergies.join(', ')}\n`;
    }
    if (profile.conditions && profile.conditions.length > 0) {
      message += `Conditions: ${profile.conditions.join(', ')}\n`;
    }
  }
  
  return message;
}

/**
 * Send incident report to emergency authorities
 * @param {Object} report - Incident report document
 * @returns {Promise<boolean>} - True if notification sent successfully
 */
async function notifyAuthorities(report) {
  try {
    // Populate vehicle profile to get medical information
    await report.populate('vehicleProfile');
    
    const message = formatReportMessage(report, report.vehicleProfile);
    
    // Get authority phone number from environment
    const authorityPhone = process.env.EMERGENCY_AUTHORITY_PHONE;
    
    if (!authorityPhone) {
      const errorMsg = 'Emergency authority phone number not configured. Set EMERGENCY_AUTHORITY_PHONE in .env file.';
      console.warn(errorMsg);
      
      // Update notification status with warning
      report.notifications.authorities.sent = false;
      report.notifications.authorities.error = errorMsg;
      await report.save();
      
      return false;
    }
    
    // Send SMS to authorities
    const smsResult = await sendSMS(authorityPhone, message);
    
    if (!smsResult.success) {
      throw new Error(smsResult.error || 'Failed to send SMS');
    }
    
    // Update notification status in report
    report.notifications.authorities.sent = true;
    report.notifications.authorities.sentAt = new Date();
    report.notifications.authorities.error = undefined;
    
    await report.save();
    
    console.log(`Authorities notified for report ${report._id}`);
    return true;
    
  } catch (error) {
    console.error(`Failed to notify authorities for report ${report._id}:`, error.message);
    
    // Update notification status with error
    report.notifications.authorities.sent = false;
    report.notifications.authorities.error = error.message;
    
    await report.save();
    
    return false;
  }
}

/**
 * Send incident report to emergency contacts
 * @param {Object} report - Incident report document
 * @param {Array} contacts - Array of emergency contact objects
 * @returns {Promise<Array>} - Array of notification results
 */
async function notifyContacts(report, contacts) {
  try {
    // Populate vehicle profile to get medical information
    if (!report.vehicleProfile.bloodType) {
      await report.populate('vehicleProfile');
    }
    
    const message = formatReportMessage(report, report.vehicleProfile);
    
    // Prepare recipients for bulk SMS
    const recipients = contacts.map(contact => ({
      phone: `${contact.countryCode || '+91'}${contact.phone}`, // Use stored country code or default to +91
      name: contact.name
    }));
    
    // Send bulk SMS to all contacts
    const results = await sendBulkSMS(recipients, message);
    
    // Update notification status for each contact
    report.notifications.contacts = contacts.map((contact, index) => {
      const result = results.details[index];
      return {
        contactId: contact._id,
        contactName: contact.name,
        sent: result.status === 'sent',
        sentAt: result.status === 'sent' ? new Date() : undefined,
        error: result.status === 'failed' ? result.error : undefined
      };
    });
    
    await report.save();
    
    console.log(`Contacts notified for report ${report._id}: ${results.sent} sent, ${results.failed} failed`);
    
    return results.details.map((detail, index) => ({
      contactId: contacts[index]._id,
      success: detail.status === 'sent',
      error: detail.error
    }));
    
  } catch (error) {
    console.error(`Failed to notify contacts for report ${report._id}:`, error.message);
    
    // Mark all contacts as failed
    report.notifications.contacts = contacts.map(contact => ({
      contactId: contact._id,
      contactName: contact.name,
      sent: false,
      error: error.message
    }));
    
    await report.save();
    
    return contacts.map(contact => ({
      contactId: contact._id,
      success: false,
      error: error.message
    }));
  }
}

/**
 * Retry failed notification with exponential backoff
 * @param {string} reportId - Incident report ID
 * @param {string} recipient - 'authorities' or contact ID
 * @param {number} attempt - Current attempt number (1-based)
 * @returns {Promise<boolean>} - True if retry successful
 */
async function retryFailedNotification(reportId, recipient, attempt = 1) {
  const maxAttempts = 3;
  
  try {
    const report = await IncidentReport.findById(reportId);
    
    if (!report) {
      throw new Error('Report not found');
    }
    
    let success = false;
    
    if (recipient === 'authorities') {
      // Retry authority notification
      success = await notifyAuthorities(report);
    } else {
      // Retry specific contact notification
      await report.populate('vehicleProfile');
      const profile = report.vehicleProfile;
      
      if (!profile || !profile.emergencyContacts) {
        throw new Error('Emergency contacts not found');
      }
      
      // Find the specific contact
      const contact = profile.emergencyContacts.find(c => c._id.toString() === recipient);
      
      if (!contact) {
        throw new Error('Contact not found');
      }
      
      // Retry notification for this contact
      const results = await notifyContacts(report, [contact]);
      success = results[0].success;
    }
    
    if (success) {
      console.log(`Retry successful for ${recipient} on report ${reportId} (attempt ${attempt})`);
      return true;
    }
    
    // If retry failed and we have attempts left, retry with exponential backoff
    if (attempt < maxAttempts) {
      const delayMs = Math.pow(2, attempt) * 1000; // 2s, 4s, 8s
      console.log(`Retry failed for ${recipient}, retrying in ${delayMs}ms (attempt ${attempt + 1}/${maxAttempts})`);
      
      await sleep(delayMs);
      return retryFailedNotification(reportId, recipient, attempt + 1);
    }
    
    console.error(`All retry attempts exhausted for ${recipient} on report ${reportId}`);
    return false;
    
  } catch (error) {
    console.error(`Retry failed for ${recipient} on report ${reportId} (attempt ${attempt}):`, error.message);
    
    // If we have attempts left, retry with exponential backoff
    if (attempt < maxAttempts) {
      const delayMs = Math.pow(2, attempt) * 1000;
      console.log(`Retrying in ${delayMs}ms (attempt ${attempt + 1}/${maxAttempts})`);
      
      await sleep(delayMs);
      return retryFailedNotification(reportId, recipient, attempt + 1);
    }
    
    return false;
  }
}

/**
 * Get notification status for a report
 * @param {string} reportId - Incident report ID
 * @returns {Promise<Object>} - Notification status object
 */
async function getNotificationStatus(reportId) {
  const report = await IncidentReport.findById(reportId);
  
  if (!report) {
    throw new Error('Report not found');
  }
  
  const contactsNotified = report.notifications.contacts.filter(c => c.sent).length;
  const totalContacts = report.notifications.contacts.length;
  
  return {
    reportId: report._id,
    authoritiesNotified: report.notifications.authorities.sent,
    contactsNotified,
    totalContacts,
    lastAttempt: report.updatedAt,
    details: {
      authorities: {
        sent: report.notifications.authorities.sent,
        sentAt: report.notifications.authorities.sentAt,
        error: report.notifications.authorities.error
      },
      contacts: report.notifications.contacts.map(c => ({
        contactId: c.contactId,
        contactName: c.contactName,
        sent: c.sent,
        sentAt: c.sentAt,
        error: c.error
      }))
    }
  };
}

module.exports = {
  notifyAuthorities,
  notifyContacts,
  retryFailedNotification,
  getNotificationStatus,
  formatReportMessage // Export for testing
};
