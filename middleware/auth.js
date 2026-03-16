// /**
//  * @desc Authentication and authorization middleware
//  * @usage Protects routes by verifying JWT tokens and enforcing role-based access
//  * @param {Array} roles - Optional array of roles allowed to access the route
//  * @throws Returns 400, 401, 403, or 404 responses based on token/user validation
//  */

// const { verifyAccessToken } = require('../utils/jwt');

// const authMiddleware = (roles = []) => {
//   return async (req, res, next) => {
//     try {
//       console.log('authMiddleware: Processing request', {
//         path: req.path,
//         authorization: req.headers.authorization ? 'Bearer [hidden]' : 'undefined',
//       });

//       // Extract token from Authorization header
//       const token = req.headers.authorization?.split(' ')[1];
//       if (!token) {
//         console.warn('authMiddleware: No token provided');
//         return res.status(400).json({ message: 'No authentication token provided' });
//       }
//       console.log('authMiddleware: Token received', token);

//       // Verify token and decode payload
//       const decoded = verifyAccessToken(token);
//       if (!decoded || !decoded.id || !decoded.role) {
//         console.warn('authMiddleware: Invalid token payload', { decoded });
//         return res.status(401).json({ message: 'Invalid token payload' });
//       }
//       console.log('authMiddleware: Token decoded', { id: decoded.id, role: decoded.role });

//       // Fetch user from database
//       const user = await require('../models/User').findById(decoded.id);
//       if (!user) {
//         return res.status(404).json({ message: 'User not found' });
//       }

//       // Enforce account status restrictions
//       if (user.status === 'deactivated') {
//         return res.status(403).json({ message: 'Account is deactivated' });
//       }
//       if (user.status === 'deleted') {
//         return res.status(403).json({ message: 'Account is marked for deletion' });
//       }
//       if (user.status === 'suspended') {
//         return res.status(403).json({ message: 'Account is suspended' });
//       }

//       req.user = decoded; // Attach decoded token payload to request

//       // Enforce role-based access if roles are specified
//       if (roles.length && !roles.includes(decoded.role)) {
//         console.warn('authMiddleware: Access denied', { role: decoded.role, required: roles });
//         return res.status(403).json({ message: 'Access denied: Insufficient permissions' });
//       }

//       next();
//     } catch (err) {
//       console.error('authMiddleware: Error verifying token', err.message, err.stack);
//       if (err.name === 'TokenExpiredError') {
//         return res.status(401).json({ message: 'Token expired' });
//       }
//       res.status(401).json({ message: 'Invalid token', error: err.message });
//     }
//   };
// };

// module.exports = authMiddleware;



/**
 * @desc Authentication and authorization middleware
 * @usage Protects routes by verifying JWT tokens and enforcing role-based access
 * @param {Array} roles - Optional array of roles allowed to access the route
 */

const { verifyAccessToken } = require('../utils/jwt');
const User = require('../models/User');

const authMiddleware = (roles = []) => {
  return async (req, res, next) => {
    try {
      console.log('authMiddleware: Processing request', {
        path: req.path,
        authorization: req.headers.authorization ? 'Bearer [hidden]' : 'undefined',
      });

      // Extract token from Authorization header
      const token = req.headers.authorization?.split(' ')[1];
      if (!token) {
        console.warn('authMiddleware: No token provided');
        return res.status(400).json({ message: 'No authentication token provided' });
      }
      console.log('authMiddleware: Token received', token);

      // Verify token and decode payload
      const decoded = verifyAccessToken(token);
      if (!decoded || !decoded.id || !decoded.role) {
        console.warn('authMiddleware: Invalid token payload', { decoded });
        return res.status(401).json({ message: 'Invalid token payload' });
      }
      console.log('authMiddleware: Token decoded', { id: decoded.id, role: decoded.role });

      // Fetch user from database
      const user = await User.findById(decoded.id);
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }

      // Enforce account status restrictions
      if (['deactivated', 'deleted', 'suspended'].includes(user.status)) {
        return res.status(403).json({ message: `Account is ${user.status}` });
      }

      // Attach user info to request for Mongoose compatibility
      req.user = {
        _id: user._id, 
          id: user._id,       // keep 'id' for routes expecting it
      // <-- required for Mongoose references like `author`
        role: user.role,
        username: user.username,
        email: user.email,
        profile: user.profile || null,
      };

      // Enforce role-based access if roles are specified
      if (roles.length && !roles.includes(user.role)) {
        console.warn('authMiddleware: Access denied', { role: user.role, required: roles });
        return res.status(403).json({ message: 'Access denied: Insufficient permissions' });
      }

      next();
    } catch (err) {
      console.error('authMiddleware: Error verifying token', err.message, err.stack);
      if (err.name === 'TokenExpiredError') {
        return res.status(401).json({ message: 'Token expired' });
      }
      res.status(401).json({ message: 'Invalid token', error: err.message });
    }
  };
};

module.exports = authMiddleware;

