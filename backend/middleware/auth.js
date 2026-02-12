const jwt = require('jsonwebtoken');

// JWT authentication middleware
const authenticateJWT = (req, res, next) => {
  try {
    // Get token from Authorization header
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'MISSING_TOKEN',
          message: 'Authentication token is required'
        }
      });
    }

    // Extract token
    const token = authHeader.substring(7); // Remove 'Bearer ' prefix

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Attach user info to request (including role if present)
    req.user = {
      id: decoded.id,
      email: decoded.email,
      role: decoded.role || 'user' // Default to 'user' if role not specified
    };
    
    next();
  } catch (error) {
    const timestamp = new Date().toISOString();
    console.error(`[${timestamp}] JWT authentication error:`, {
      error: error.message,
      errorName: error.name,
      context: 'authenticateJWT middleware'
    });
    
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        error: {
          code: 'INVALID_TOKEN',
          message: 'Invalid authentication token'
        }
      });
    }
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        error: {
          code: 'EXPIRED_TOKEN',
          message: 'Authentication token has expired'
        }
      });
    }
    
    return res.status(401).json({
      success: false,
      error: {
        code: 'AUTHENTICATION_ERROR',
        message: 'Authentication failed'
      }
    });
  }
};

// Authority role validation middleware
const authenticateAuthority = (req, res, next) => {
  try {
    // Get token from Authorization header
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'MISSING_TOKEN',
          message: 'Authentication token is required'
        }
      });
    }

    // Extract token
    const token = authHeader.substring(7); // Remove 'Bearer ' prefix

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Check for "authority" role in payload
    if (decoded.role !== 'authority') {
      return res.status(403).json({
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: 'Access denied. Authority role required'
        }
      });
    }
    
    // Attach user info to request object
    req.user = {
      id: decoded.id,
      email: decoded.email,
      role: decoded.role
    };
    
    next();
  } catch (error) {
    const timestamp = new Date().toISOString();
    console.error(`[${timestamp}] Authority authentication error:`, {
      error: error.message,
      errorName: error.name,
      context: 'authenticateAuthority middleware'
    });
    
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        error: {
          code: 'INVALID_TOKEN',
          message: 'Invalid authentication token'
        }
      });
    }
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        error: {
          code: 'EXPIRED_TOKEN',
          message: 'Authentication token has expired'
        }
      });
    }
    
    return res.status(401).json({
      success: false,
      error: {
        code: 'AUTHENTICATION_ERROR',
        message: 'Authentication failed'
      }
    });
  }
};

// Authorization middleware for incident report access
// Allows access to: report owner, emergency authorities, and designated emergency contacts
const authorizeReportAccess = async (req, res, next) => {
  try {
    const { reportId } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role;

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

    // Import models (lazy loading to avoid circular dependencies)
    const IncidentReport = require('../models/IncidentReport');
    const MedicalProfile = require('../models/MedicalProfile');

    // Find the incident report
    const report = await IncidentReport.findById(reportId).populate('vehicleProfile');

    if (!report) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'REPORT_NOT_FOUND',
          message: 'Incident report not found'
        }
      });
    }

    // Check if user is the report owner
    if (report.userId.toString() === userId) {
      req.report = report; // Attach report to request for use in route handler
      return next();
    }

    // Check if user is an emergency authority
    if (userRole === 'authority') {
      req.report = report; // Attach report to request for use in route handler
      return next();
    }

    // Check if user is a designated emergency contact
    if (report.vehicleProfile && report.vehicleProfile.emergencyContacts) {
      // Get the user's phone number to match against emergency contacts
      const User = require('../models/User');
      const currentUser = await User.findById(userId);
      
      if (currentUser) {
        const isEmergencyContact = report.vehicleProfile.emergencyContacts.some(
          contact => contact.phone === currentUser.phone
        );
        
        if (isEmergencyContact) {
          req.report = report; // Attach report to request for use in route handler
          return next();
        }
      }
    }

    // If none of the above conditions are met, deny access
    return res.status(403).json({
      success: false,
      error: {
        code: 'FORBIDDEN',
        message: 'Access denied. You do not have permission to access this report'
      }
    });

  } catch (error) {
    const timestamp = new Date().toISOString();
    console.error(`[${timestamp}] Authorization error:`, {
      error: error.message,
      stack: error.stack,
      reportId: req.params.reportId,
      userId: req.user?.id,
      context: 'authorizeReportAccess middleware'
    });

    return res.status(500).json({
      success: false,
      error: {
        code: 'AUTHORIZATION_ERROR',
        message: 'Failed to verify access permissions'
      }
    });
  }
};

module.exports = { authenticateJWT, authenticateAuthority, authorizeReportAccess };
