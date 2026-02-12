/**
 * HTTPS Enforcement Middleware
 * Ensures all photo report endpoints use HTTPS in production
 */

/**
 * Middleware to enforce HTTPS for sensitive endpoints
 * Redirects HTTP requests to HTTPS in production
 * Allows HTTP in development and test environments
 */
function enforceHTTPS(req, res, next) {
  // Skip HTTPS enforcement in development and test environments
  if (process.env.NODE_ENV === 'development' || process.env.NODE_ENV === 'test') {
    return next();
  }

  // Check if request is secure (HTTPS)
  const isSecure = req.secure || 
                   req.headers['x-forwarded-proto'] === 'https' ||
                   req.protocol === 'https';

  if (!isSecure) {
    // Log the insecure request attempt
    const timestamp = new Date().toISOString();
    console.warn(`[${timestamp}] INSECURE REQUEST BLOCKED:`, {
      method: req.method,
      path: req.path,
      protocol: req.protocol,
      headers: {
        'x-forwarded-proto': req.headers['x-forwarded-proto']
      },
      ip: req.ip,
      context: 'HTTPS enforcement',
      severity: 'SECURITY_WARNING'
    });

    // Return error response instead of redirecting
    // (redirecting POST requests can cause data loss)
    return res.status(403).json({
      success: false,
      error: {
        code: 'HTTPS_REQUIRED',
        message: 'HTTPS is required for this endpoint. Please use https:// instead of http://'
      }
    });
  }

  // Request is secure, proceed
  next();
}

/**
 * Middleware to set security headers for photo report endpoints
 */
function setSecurityHeaders(req, res, next) {
  // Strict Transport Security - force HTTPS for 1 year
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  
  // Prevent MIME type sniffing
  res.setHeader('X-Content-Type-Options', 'nosniff');
  
  // Prevent clickjacking
  res.setHeader('X-Frame-Options', 'DENY');
  
  // XSS Protection
  res.setHeader('X-XSS-Protection', '1; mode=block');
  
  // Content Security Policy
  res.setHeader('Content-Security-Policy', "default-src 'self'");
  
  next();
}

module.exports = {
  enforceHTTPS,
  setSecurityHeaders
};
