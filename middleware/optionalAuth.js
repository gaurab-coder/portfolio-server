/**
 * @desc Optional authentication middleware
 * @usage Verifies JWT token if provided, but allows unauthenticated requests to proceed as guest
 * @returns Attaches decoded user data to req.user if token is valid, otherwise null
 */

const { verifyAccessToken } = require('../utils/jwt');

const optionalAuth = () => {
  return async (req, res, next) => {
    try {
      console.log('optionalAuth: Processing request', {
        path: req.path,
        authorization: req.headers.authorization ? 'Bearer [hidden]' : 'undefined',
      });

      // Extract token from Authorization header if provided
      const token = req.headers.authorization?.split(' ')[1];

      if (!token) {
        console.warn('optionalAuth: No token provided - proceeding as guest');
        req.user = null;
        return next();
      }

      console.log('optionalAuth: Token received', token);

      // Verify token and decode payload
      const decoded = verifyAccessToken(token);
      if (!decoded || !decoded.id || !decoded.role) {
        console.warn('optionalAuth: Invalid token payload - proceeding as guest', { decoded });
        req.user = null;
        return next();
      }

      console.log('optionalAuth: Token decoded', { id: decoded.id, role: decoded.role });

      // Attach decoded user data to request
      req.user = decoded;

      next();
    } catch (err) {
      console.error('optionalAuth: Error verifying token', err.message, err.stack);

      // Handle token expiration gracefully for guests
      if (err.name === 'TokenExpiredError') {
        console.warn('optionalAuth: Token expired - proceeding as guest');
        req.user = null;
        return next();
      }

      // Any other error → treat as guest
      req.user = null;
      next();
    }
  };
};

module.exports = optionalAuth;
