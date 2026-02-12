/**
 * Photo Validation Service
 * Validates captured photos and GPS data for incident reports
 */

/**
 * Validates that a photo is from camera source, not gallery
 * Task 7.3: Detect and reject gallery images
 * Requirements 1.3, 5.5: Reject gallery images with clear error message
 * @param {Object} photo - CapturedPhoto object
 * @returns {Object} ValidationResult with isValid and errors array
 */
function validatePhotoSource(photo) {
  const errors = [];

  if (!photo) {
    errors.push('Photo data is required');
    return { isValid: false, errors };
  }

  if (!photo.source) {
    errors.push('Photo source is required');
  } else if (photo.source !== 'camera') {
    // Task 7.3: Clear error message for gallery image rejection
    errors.push('Photo must be captured from camera, not selected from gallery. Live photos are required to ensure the image is current and genuine.');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Validates that all required metadata is present
 * @param {Object} photo - CapturedPhoto object
 * @param {Object} gps - GPSCoordinates object
 * @returns {Object} ValidationResult with isValid and errors array
 */
function validateMetadata(photo, gps) {
  const errors = [];

  // Validate photo metadata
  if (!photo) {
    errors.push('Photo data is required');
    return { isValid: false, errors };
  }

  if (!photo.imageData) {
    errors.push('Photo image data is required');
  }

  if (!photo.captureTimestamp) {
    errors.push('Photo capture timestamp is required');
  } else {
    const timestamp = new Date(photo.captureTimestamp);
    if (isNaN(timestamp.getTime())) {
      errors.push('Invalid capture timestamp');
    }
  }

  if (!photo.format) {
    errors.push('Photo format is required');
  } else if (!['image/jpeg', 'image/png'].includes(photo.format)) {
    errors.push('Photo format must be image/jpeg or image/png');
  }

  if (photo.size === undefined || photo.size === null) {
    errors.push('Photo size is required');
  } else if (typeof photo.size !== 'number' || photo.size <= 0) {
    errors.push('Photo size must be a positive number');
  }

  // Validate GPS metadata
  if (!gps) {
    errors.push('GPS coordinates are required');
    return { isValid: false, errors };
  }

  if (gps.latitude === undefined || gps.latitude === null) {
    errors.push('GPS latitude is required');
  }

  if (gps.longitude === undefined || gps.longitude === null) {
    errors.push('GPS longitude is required');
  }

  if (gps.accuracy === undefined || gps.accuracy === null) {
    errors.push('GPS accuracy is required');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Validates image format and size constraints
 * @param {Object} photo - CapturedPhoto object
 * @returns {Object} ValidationResult with isValid and errors array
 */
function validateImageConstraints(photo) {
  const errors = [];
  const MAX_SIZE = 10 * 1024 * 1024; // 10MB

  if (!photo) {
    errors.push('Photo data is required');
    return { isValid: false, errors };
  }

  // Validate format
  if (!photo.format) {
    errors.push('Photo format is required');
  } else if (!['image/jpeg', 'image/png'].includes(photo.format)) {
    errors.push('Unsupported image format. Only JPEG and PNG are allowed');
  }

  // Validate size
  if (photo.size === undefined || photo.size === null) {
    errors.push('Photo size is required');
  } else if (typeof photo.size !== 'number') {
    errors.push('Photo size must be a number');
  } else if (photo.size <= 0) {
    errors.push('Photo size must be greater than 0');
  } else if (photo.size > MAX_SIZE) {
    errors.push(`Photo size exceeds maximum allowed size of ${MAX_SIZE / (1024 * 1024)}MB`);
  }

  // Validate image data is present
  if (!photo.imageData && photo.imageData !== '') {
    errors.push('Photo image data is required');
  } else if (photo.imageData === '') {
    errors.push('Photo image data cannot be empty');
  } else if (typeof photo.imageData !== 'string') {
    errors.push('Photo image data must be a string');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Validates GPS coordinates are within valid ranges
 * @param {Object} gps - GPSCoordinates object
 * @returns {Object} ValidationResult with isValid and errors array
 */
function validateGPSCoordinates(gps) {
  const errors = [];

  if (!gps) {
    errors.push('GPS coordinates are required');
    return { isValid: false, errors };
  }

  // Validate latitude
  if (gps.latitude === undefined || gps.latitude === null) {
    errors.push('Latitude is required');
  } else if (typeof gps.latitude !== 'number') {
    errors.push('Latitude must be a number');
  } else if (isNaN(gps.latitude)) {
    errors.push('Latitude cannot be NaN');
  } else if (gps.latitude < -90 || gps.latitude > 90) {
    errors.push('Latitude must be between -90 and 90 degrees');
  }

  // Validate longitude
  if (gps.longitude === undefined || gps.longitude === null) {
    errors.push('Longitude is required');
  } else if (typeof gps.longitude !== 'number') {
    errors.push('Longitude must be a number');
  } else if (isNaN(gps.longitude)) {
    errors.push('Longitude cannot be NaN');
  } else if (gps.longitude < -180 || gps.longitude > 180) {
    errors.push('Longitude must be between -180 and 180 degrees');
  }

  // Validate accuracy
  if (gps.accuracy === undefined || gps.accuracy === null) {
    errors.push('GPS accuracy is required');
  } else if (typeof gps.accuracy !== 'number') {
    errors.push('GPS accuracy must be a number');
  } else if (isNaN(gps.accuracy)) {
    errors.push('GPS accuracy cannot be NaN');
  } else if (gps.accuracy < 0) {
    errors.push('GPS accuracy must be a non-negative number');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Validates complete photo report data
 * @param {Object} photo - CapturedPhoto object
 * @param {Object} gps - GPSCoordinates object
 * @returns {Object} ValidationResult with isValid and errors array
 */
function validatePhotoReport(photo, gps) {
  const errors = [];

  // Validate photo source
  const sourceValidation = validatePhotoSource(photo);
  if (!sourceValidation.isValid) {
    errors.push(...sourceValidation.errors);
  }

  // Validate metadata
  const metadataValidation = validateMetadata(photo, gps);
  if (!metadataValidation.isValid) {
    errors.push(...metadataValidation.errors);
  }

  // Validate image constraints
  const constraintsValidation = validateImageConstraints(photo);
  if (!constraintsValidation.isValid) {
    errors.push(...constraintsValidation.errors);
  }

  // Validate GPS coordinates
  const gpsValidation = validateGPSCoordinates(gps);
  if (!gpsValidation.isValid) {
    errors.push(...gpsValidation.errors);
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

module.exports = {
  validatePhotoSource,
  validateMetadata,
  validateImageConstraints,
  validateGPSCoordinates,
  validatePhotoReport
};
