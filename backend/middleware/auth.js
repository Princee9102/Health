const jwt = require('jsonwebtoken');
const admin = require('firebase-admin');
const path = require('path');

// Initialize firebase-admin if not already initialized
if (!admin.apps.length) {
  try {
    const serviceAccountPath = path.join(__dirname, '../firebaseServiceAccountKey.json');
    admin.initializeApp({
      credential: admin.credential.cert(require(serviceAccountPath)),
    });
  } catch (error) {
    console.log('⚠️ Firebase Admin failed to initialize in auth middleware (using credentials fallback):', error.message);
  }
}

// Verify JWT token or Firebase ID token
exports.authenticate = async (req, res, next) => {
  try {
    // Get token from header
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. No token provided.',
      });
    }

    const token = authHeader.split(' ')[1];

    // Method 1: Try to verify as Custom JWT
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'demo-secret-key');
      req.user = decoded;
      return next();
    } catch (jwtError) {
      // If custom JWT fails, try Firebase ID Token (Method 2)
      try {
        if (admin.apps.length > 0) {
          const decodedToken = await admin.auth().verifyIdToken(token);
          
          // Determine role
          let role = 'patient';
          if (decodedToken.email === 'admin@healthclinic.com') {
            role = 'admin';
          }
          
          req.user = {
            userId: decodedToken.uid,
            email: decodedToken.email,
            role: role,
          };
          return next();
        } else {
          throw new Error('Firebase Admin not initialized');
        }
      } catch (firebaseError) {
        // Both verification methods failed
        return res.status(403).json({
          success: false,
          message: 'Invalid or expired token.',
        });
      }
    }
  } catch (error) {
    console.error('Authentication error:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal authentication error.',
    });
  }
};

// Check if user is admin
exports.isAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Admin privileges required.',
    });
  }
  next();
};

// Optional authentication
exports.optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'demo-secret-key');
        req.user = decoded;
      } catch (jwtError) {
        try {
          if (admin.apps.length > 0) {
            const decodedToken = await admin.auth().verifyIdToken(token);
            let role = 'patient';
            if (decodedToken.email === 'admin@healthclinic.com') {
              role = 'admin';
            }
            req.user = {
              userId: decodedToken.uid,
              email: decodedToken.email,
              role: role,
            };
          }
        } catch (e) {}
      }
    }
    next();
  } catch (error) {
    next();
  }
};

// Check if user is a doctor
exports.authorizeDoctor = (req, res, next) => {
  if (req.user.role !== 'doctor') {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Doctor privileges required.',
    });
  }
  next();
};
