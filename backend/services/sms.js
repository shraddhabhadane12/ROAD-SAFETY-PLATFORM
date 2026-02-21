const twilio = require('twilio');

// Initialize Twilio client with credentials from environment variables
const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const twilioPhoneNumber = process.env.TWILIO_PHONE_NUMBER;
const messagingServiceSid = process.env.TWILIO_MESSAGING_SERVICE_SID;

// Validate Twilio configuration on module load
if (!accountSid || !authToken) {
  console.warn('Warning: Twilio credentials not configured. SMS functionality will not work.');
}

if (!twilioPhoneNumber && !messagingServiceSid) {
  console.warn('Warning: Neither TWILIO_PHONE_NUMBER nor TWILIO_MESSAGING_SERVICE_SID configured. SMS functionality will not work.');
}

// Only initialize Twilio client if credentials are valid (start with AC for accountSid)
// In test mode, this will be null and the mock will be used instead
let client = null;
if (accountSid && authToken && accountSid.startsWith('AC')) {
  client = twilio(accountSid, authToken);
}

/**
 * Sleep utility for retry delays
 * @param {number} ms - Milliseconds to sleep
 * @returns {Promise<void>}
 */
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Send SMS with retry logic (3 attempts with exponential backoff)
 * @param {string} to - Recipient phone number (E.164 format recommended)
 * @param {string} message - SMS message content
 * @param {number} attempt - Current attempt number (internal use)
 * @returns {Promise<Object>} - Result object with success status and error if applicable
 * @throws {Error} - If all retry attempts fail
 */
async function sendSMS(to, message, attempt = 1) {
  const maxAttempts = 3;
  
  // Validate Twilio client is initialized
  if (!client) {
    const errorMsg = 'SMS notifications disabled. Configure TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_PHONE_NUMBER in .env to enable.';
    console.warn(errorMsg);
    return {
      success: false,
      error: errorMsg
    };
  }

  // Validate inputs
  if (!to || typeof to !== 'string') {
    return {
      success: false,
      error: 'Invalid recipient phone number'
    };
  }
  
  if (!message || typeof message !== 'string') {
    return {
      success: false,
      error: 'Invalid message content'
    };
  }

  try {
    // Prepare message options
    const messageOptions = {
      body: message,
      to: to
    };

    // Use MessagingServiceSid if available, otherwise use phone number
    if (messagingServiceSid) {
      messageOptions.messagingServiceSid = messagingServiceSid;
    } else if (twilioPhoneNumber) {
      messageOptions.from = twilioPhoneNumber;
    } else {
      return {
        success: false,
        error: 'Neither MessagingServiceSid nor phone number configured'
      };
    }

    // Attempt to send SMS via Twilio
    const response = await client.messages.create(messageOptions);

    console.log(`SMS sent successfully to ${to} (attempt ${attempt}): ${response.sid}`);
    return {
      success: true,
      sid: response.sid,
      response
    };

  } catch (error) {
    const timestamp = new Date().toISOString();
    console.error(`[${timestamp}] SMS send failed to ${to} (attempt ${attempt}/${maxAttempts}):`, {
      error: error.message,
      stack: error.stack,
      recipient: to,
      attempt: attempt,
      context: 'sendSMS'
    });

    // If we haven't exhausted all attempts, retry with exponential backoff
    if (attempt < maxAttempts) {
      // Exponential backoff: 1s, 2s, 4s
      const delayMs = Math.pow(2, attempt - 1) * 1000;
      console.log(`Retrying in ${delayMs}ms...`);
      
      await sleep(delayMs);
      return sendSMS(to, message, attempt + 1);
    }

    // All attempts exhausted, return error
    return {
      success: false,
      error: `Failed to send SMS after ${maxAttempts} attempts: ${error.message}`
    };
  }
}

/**
 * Send SMS to multiple recipients with individual retry logic
 * @param {Array<{phone: string, name: string}>} recipients - Array of recipient objects
 * @param {string} message - SMS message content
 * @returns {Promise<Object>} - Object with sent and failed counts and details
 */
async function sendBulkSMS(recipients, message) {
  const results = {
    sent: 0,
    failed: 0,
    details: []
  };

  // Send to each recipient independently (failures don't stop others)
  const promises = recipients.map(async (recipient) => {
    try {
      const result = await sendSMS(recipient.phone, message);
      
      if (result.success) {
        results.sent++;
        results.details.push({
          phone: recipient.phone,
          name: recipient.name,
          status: 'sent',
          sid: result.sid
        });
      } else {
        results.failed++;
        results.details.push({
          phone: recipient.phone,
          name: recipient.name,
          status: 'failed',
          error: result.error
        });
      }
    } catch (error) {
      results.failed++;
      results.details.push({
        phone: recipient.phone,
        name: recipient.name,
        status: 'failed',
        error: error.message
      });
    }
  });

  // Wait for all SMS attempts to complete
  await Promise.all(promises);

  return results;
}

module.exports = {
  sendSMS,
  sendBulkSMS
};
