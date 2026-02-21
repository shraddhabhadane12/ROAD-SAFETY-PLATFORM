const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

// PDF Styling Constants
const COLORS = {
  PRIMARY: '#DC2626',
  TEXT_PRIMARY: '#000',
  TEXT_SECONDARY: '#333',
  TEXT_TERTIARY: '#666',
  TEXT_LIGHT: '#999',
  SUCCESS: '#10B981',
  WARNING: '#F59E0B',
  ERROR: '#EF4444',
  INFO: '#3B82F6',
  PURPLE: '#8B5CF6',
  LINK: '#2563EB',
  SEVERITY: {
    low: '#10B981',
    medium: '#F59E0B',
    high: '#EF4444',
    critical: '#DC2626'
  }
};

const FONTS = {
  TITLE: 24,
  SECTION_HEADER: 16,
  BODY: 11,
  SMALL: 10,
  TINY: 9,
  FOOTER: 8
};

const SPACING = {
  SECTION: 1,
  SUBSECTION: 0.5
};

const IMAGE_CONSTRAINTS = {
  MAX_WIDTH: 500,
  MAX_HEIGHT: 300
};

/**
 * Add section header to PDF
 * @param {PDFDocument} doc - PDF document instance
 * @param {string} title - Section title
 */
function addSectionHeader(doc, title) {
  doc.fontSize(FONTS.SECTION_HEADER)
     .fillColor(COLORS.TEXT_PRIMARY)
     .text(title, { underline: true });
  doc.moveDown(SPACING.SUBSECTION);
}

/**
 * Add PDF header with report information
 * @param {PDFDocument} doc - PDF document instance
 * @param {Object} report - Report data
 */
function addReportHeader(doc, report) {
  doc.fontSize(FONTS.TITLE)
     .fillColor(COLORS.PRIMARY)
     .text('EMERGENCY INCIDENT REPORT', { align: 'center' });
  doc.moveDown(SPACING.SUBSECTION);
  
  doc.fontSize(FONTS.SMALL)
     .fillColor(COLORS.TEXT_TERTIARY)
     .text(`Report ID: ${report._id}`, { align: 'center' })
     .text(`Alert Number: ${report.alertNumber || 'N/A'}`, { align: 'center' });
  doc.moveDown(SPACING.SECTION);

  // Horizontal line
  doc.strokeColor(COLORS.PRIMARY)
     .lineWidth(2)
     .moveTo(50, doc.y)
     .lineTo(545, doc.y)
     .stroke();
  doc.moveDown(SPACING.SECTION);
}

/**
 * Add report details section
 * @param {PDFDocument} doc - PDF document instance
 * @param {Object} report - Report data
 */
function addReportDetails(doc, report) {
  addSectionHeader(doc, 'Report Details');
  
  doc.fontSize(FONTS.BODY).fillColor(COLORS.TEXT_SECONDARY);
  doc.text(`Date & Time: ${new Date(report.createdAt).toLocaleString('en-US', { 
    dateStyle: 'full', 
    timeStyle: 'long' 
  })}`);
  doc.text(`Status: ${report.status.toUpperCase()}`);
  doc.text(`Injured Count: ${report.injuredCount || 0}`);
  doc.moveDown(SPACING.SECTION);
}

/**
 * Add severity analysis section
 * @param {PDFDocument} doc - PDF document instance
 * @param {Object} report - Report data
 */
function addSeverityAnalysis(doc, report) {
  if (!report.severity || report.severity.level === 'unknown') {
    return;
  }

  addSectionHeader(doc, 'Severity Analysis');
  
  const severityColor = COLORS.SEVERITY[report.severity.level] || COLORS.TEXT_TERTIARY;
  
  doc.fontSize(FONTS.BODY).fillColor(severityColor);
  doc.text(`Level: ${report.severity.level.toUpperCase()}`);
  doc.fillColor(COLORS.TEXT_SECONDARY);
  doc.text(`Confidence: ${(report.severity.confidence * 100).toFixed(1)}%`);
  
  if (report.severity.detectedClass) {
    doc.text(`Detected: ${report.severity.detectedClass}`);
  }
  doc.moveDown(SPACING.SECTION);
}

/**
 * Add location section
 * @param {PDFDocument} doc - PDF document instance
 * @param {Object} report - Report data
 */
function addLocationSection(doc, report) {
  addSectionHeader(doc, 'Location');
  
  doc.fontSize(FONTS.BODY).fillColor(COLORS.TEXT_SECONDARY);
  const [longitude, latitude] = report.location.coordinates;
  doc.text(`Latitude: ${latitude.toFixed(6)}`);
  doc.text(`Longitude: ${longitude.toFixed(6)}`);
  doc.text(`Accuracy: ${report.location.accuracy.toFixed(2)} meters`);
  
  const mapsUrl = `https://maps.google.com/?q=${latitude},${longitude}`;
  doc.text(`Google Maps: ${mapsUrl}`, {
    link: mapsUrl,
    underline: true,
    color: COLORS.LINK
  });
  doc.moveDown(SPACING.SECTION);
}

/**
 * Add victim information section
 * @param {PDFDocument} doc - PDF document instance
 * @param {Object} victim - Victim data
 * @param {Object} medicalProfile - Medical profile data
 */
function addVictimInformation(doc, victim, medicalProfile) {
  addSectionHeader(doc, 'Victim Information');
  
  doc.fontSize(FONTS.BODY).fillColor(COLORS.TEXT_SECONDARY);
  doc.text(`Name: ${victim.name}`);
  doc.text(`Blood Type: ${medicalProfile.bloodType}`);
  
  if (medicalProfile.allergies?.length > 0) {
    doc.fillColor(COLORS.ERROR)
       .text(`⚠ Allergies: ${medicalProfile.allergies.join(', ')}`);
  }
  
  if (medicalProfile.medications?.length > 0) {
    doc.fillColor(COLORS.INFO)
       .text(`💊 Medications: ${medicalProfile.medications.join(', ')}`);
  }
  
  if (medicalProfile.conditions?.length > 0) {
    doc.fillColor(COLORS.PURPLE)
       .text(`🏥 Conditions: ${medicalProfile.conditions.join(', ')}`);
  }
  doc.moveDown(SPACING.SECTION);
}

/**
 * Add emergency contacts section
 * @param {PDFDocument} doc - PDF document instance
 * @param {Object} medicalProfile - Medical profile data
 * @param {Object} report - Report data for notification status
 */
function addEmergencyContacts(doc, medicalProfile, report) {
  if (!medicalProfile.emergencyContacts?.length) {
    return;
  }

  addSectionHeader(doc, 'Emergency Contacts');
  
  medicalProfile.emergencyContacts.forEach((contact, index) => {
    doc.fontSize(FONTS.BODY).fillColor(COLORS.TEXT_SECONDARY);
    doc.text(`${index + 1}. ${contact.name} (${contact.relationship})`);
    doc.text(`   Phone: ${contact.phone}`, { indent: 20 });
    
    // Check notification status
    const contactNotification = report.notifications.contacts.find(
      c => c.contactId?.toString() === contact._id.toString()
    );
    
    if (contactNotification) {
      if (contactNotification.sent) {
        doc.fillColor(COLORS.SUCCESS)
           .text(`   ✓ Notified at ${new Date(contactNotification.sentAt).toLocaleString()}`, { indent: 20 });
      } else {
        doc.fillColor(COLORS.ERROR)
           .text(`   ✗ Notification failed: ${contactNotification.error || 'Unknown error'}`, { indent: 20 });
      }
    }
    doc.moveDown(SPACING.SUBSECTION);
  });
  doc.moveDown(SPACING.SUBSECTION);
}

/**
 * Add notification status section
 * @param {PDFDocument} doc - PDF document instance
 * @param {Object} report - Report data
 */
function addNotificationStatus(doc, report) {
  addSectionHeader(doc, 'Notification Status');
  
  doc.fontSize(FONTS.BODY).fillColor(COLORS.TEXT_SECONDARY);
  
  // Authorities notification
  if (report.notifications.authorities.sent) {
    doc.fillColor(COLORS.SUCCESS)
       .text(`✓ Authorities notified at ${new Date(report.notifications.authorities.sentAt).toLocaleString()}`);
  } else {
    doc.fillColor(COLORS.ERROR)
       .text(`✗ Authorities notification failed: ${report.notifications.authorities.error || 'Pending'}`);
  }
  
  // Contact summary
  const totalContacts = report.notifications.contacts.length;
  const notifiedContacts = report.notifications.contacts.filter(c => c.sent).length;
  doc.fillColor(COLORS.TEXT_SECONDARY)
     .text(`Contacts: ${notifiedContacts}/${totalContacts} notified`);
  doc.moveDown(SPACING.SECTION);
}

/**
 * Add incident photo section
 * @param {PDFDocument} doc - PDF document instance
 * @param {Object} report - Report data
 */
function addIncidentPhoto(doc, report) {
  if (!report.photo?.imageData) {
    return;
  }

  addSectionHeader(doc, 'Incident Photo');
  
  try {
    // Convert base64 to buffer
    const base64Data = report.photo.imageData.replace(/^data:image\/\w+;base64,/, '');
    const imageBuffer = Buffer.from(base64Data, 'base64');
    
    // Add image to PDF (scaled to fit)
    doc.image(imageBuffer, {
      fit: [IMAGE_CONSTRAINTS.MAX_WIDTH, IMAGE_CONSTRAINTS.MAX_HEIGHT],
      align: 'center'
    });
    doc.moveDown(SPACING.SUBSECTION);
    
    doc.fontSize(FONTS.SMALL).fillColor(COLORS.TEXT_TERTIARY);
    doc.text(`Captured: ${new Date(report.photo.captureTimestamp).toLocaleString()}`, { align: 'center' });
    doc.text(`Source: ${report.photo.source}`, { align: 'center' });
    doc.moveDown(SPACING.SECTION);
  } catch (error) {
    console.error('Error adding image to PDF:', error);
    doc.fontSize(FONTS.SMALL)
       .fillColor(COLORS.ERROR)
       .text('Error: Unable to include photo in report');
    doc.moveDown(SPACING.SECTION);
  }
}

/**
 * Add voice note section
 * @param {PDFDocument} doc - PDF document instance
 * @param {Object} report - Report data
 */
function addVoiceNote(doc, report) {
  if (!report.voiceNote?.audioData) {
    return;
  }

  addSectionHeader(doc, 'Voice Note');
  
  doc.fontSize(FONTS.BODY).fillColor(COLORS.TEXT_SECONDARY);
  doc.text(`Duration: ${report.voiceNote.duration || 0} seconds`);
  doc.text(`Format: ${report.voiceNote.format}`);
  doc.text(`Recorded: ${new Date(report.voiceNote.recordTimestamp).toLocaleString()}`);
  doc.fillColor(COLORS.TEXT_TERTIARY)
     .fontSize(FONTS.TINY)
     .text('(Audio data available in digital format)');
  doc.moveDown(SPACING.SECTION);
}

/**
 * Add PDF footer
 * @param {PDFDocument} doc - PDF document instance
 */
function addFooter(doc) {
  doc.fontSize(FONTS.FOOTER).fillColor(COLORS.TEXT_LIGHT);
  const footerY = doc.page.height - 50;
  doc.text('This is an automated emergency report generated by ResQ Platform', 50, footerY, {
    align: 'center',
    width: doc.page.width - 100
  });
  doc.text(`Generated on: ${new Date().toLocaleString()}`, {
    align: 'center'
  });
}

/**
 * Generate PDF report for an incident
 * @param {Object} report - Incident report data
 * @param {Object} victim - Victim information
 * @param {Object} medicalProfile - Medical profile data
 * @returns {Promise<Buffer>} PDF buffer
 */
async function generateIncidentReportPDF(report, victim, medicalProfile) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: 'A4', margin: 50 });
      const chunks = [];

      // Collect PDF data
      doc.on('data', chunk => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      // Build PDF sections
      addReportHeader(doc, report);
      addReportDetails(doc, report);
      addSeverityAnalysis(doc, report);
      addLocationSection(doc, report);
      addVictimInformation(doc, victim, medicalProfile);
      addEmergencyContacts(doc, medicalProfile, report);
      addNotificationStatus(doc, report);
      addIncidentPhoto(doc, report);
      addVoiceNote(doc, report);
      addFooter(doc);

      // Finalize PDF
      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}

/**
 * Save PDF to file system
 * @param {Buffer} pdfBuffer - PDF buffer
 * @param {String} reportId - Report ID
 * @returns {Promise<String>} File path
 */
async function savePDFToFile(pdfBuffer, reportId) {
  const reportsDir = path.join(__dirname, '../reports');
  
  // Create reports directory if it doesn't exist
  if (!fs.existsSync(reportsDir)) {
    fs.mkdirSync(reportsDir, { recursive: true });
  }
  
  const filename = `incident-report-${reportId}-${Date.now()}.pdf`;
  const filepath = path.join(reportsDir, filename);
  
  await fs.promises.writeFile(filepath, pdfBuffer);
  
  return filepath;
}

module.exports = {
  generateIncidentReportPDF,
  savePDFToFile
};
