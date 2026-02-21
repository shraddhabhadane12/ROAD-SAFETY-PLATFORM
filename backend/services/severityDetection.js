/**
 * Severity Detection Service
 * Integrates with Python ML service for accident severity detection
 */

const axios = require('axios');

const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://localhost:5001';

/**
 * Analyze accident severity using ML model
 * @param {string} base64Image - Base64 encoded image
 * @returns {Promise<Object>} Severity analysis result
 */
async function analyzeSeverity(base64Image) {
  try {
    // Call Python ML service
    const response = await axios.post(`${ML_SERVICE_URL}/analyze`, {
      image: base64Image
    }, {
      timeout: 10000, // 10 second timeout
      headers: {
        'Content-Type': 'application/json'
      }
    });

    const result = response.data;

    return {
      level: result.severity || 'unknown',
      confidence: result.confidence || 0,
      detectedClass: result.details?.detected_class || 'unknown',
      boundingBox: result.details?.bounding_box || null,
      analyzedAt: new Date(),
      source: 'roboflow',
      modelVersion: result.model_version || 'car-accident-severity/1'
    };

  } catch (error) {
    console.error('ML Service Error:', error.message);

    // Fallback: return unknown severity
    return {
      level: 'unknown',
      confidence: 0,
      detectedClass: 'error',
      error: error.message,
      analyzedAt: new Date(),
      source: 'roboflow'
    };
  }
}

/**
 * Check if ML service is available
 * @returns {Promise<boolean>}
 */
async function checkMLServiceHealth() {
  try {
    const response = await axios.get(`${ML_SERVICE_URL}/health`, {
      timeout: 3000
    });
    return response.status === 200;
  } catch (error) {
    console.error('ML Service health check failed:', error.message);
    return false;
  }
}

module.exports = {
  analyzeSeverity,
  checkMLServiceHealth
};
