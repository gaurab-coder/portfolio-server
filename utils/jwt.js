/**
 * @desc Utility for JWT token generation and verification
 * @usage Provides functions to generate access/refresh tokens and verify them
 * @note Tokens include user ID and role for authorization purposes
 */

const jwt = require('jsonwebtoken');

/**
 * @desc Generates a JWT access token for a user
 * @param {Object} user - User object containing `_id` and `role`
 * @returns {string} Signed JWT token valid for 7 days
 * @throws Error if user data is invalid
 */
const generateAccessToken = (user) => {
  if (!user._id || !user.role) {
    throw new Error('Invalid user data for access token');
  }
  return jwt.sign(
    { id: user._id.toString(), role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
};

/**
 * @desc Generates a JWT refresh token for a user
 * @param {Object} user - User object containing `_id` and `role`
 * @returns {string} Signed JWT refresh token valid for 7 days
 * @throws Error if user data is invalid
 */
const generateRefreshToken = (user) => {
  if (!user._id || !user.role) {
    throw new Error('Invalid user data for refresh token');
  }
  return jwt.sign(
    { id: user._id.toString(), role: user.role },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: '7d' }
  );
};

/**
 * @desc Verifies a JWT access token
 * @param {string} token - JWT access token
 * @returns {Object} Decoded payload containing user ID and role
 * @throws Error if token is missing or invalid
 */
const verifyAccessToken = (token) => {
  if (!token) throw new Error('No token provided');
  return jwt.verify(token, process.env.JWT_SECRET);
};

/**
 * @desc Verifies a JWT refresh token
 * @param {string} token - JWT refresh token
 * @returns {Object} Decoded payload containing user ID and role
 * @throws Error if token is missing or invalid
 */
const verifyRefreshToken = (token) => {
  if (!token) throw new Error('No refresh token provided');
  return jwt.verify(token, process.env.JWT_REFRESH_SECRET);
};

module.exports = {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
};
