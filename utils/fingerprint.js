/**
 * @desc Generates a unique fingerprint for a request
 * @usage Used for tracking sessions, rate-limiting, or device recognition
 * @param {Request} req - Express request object
 * @returns {string} A string representing a unique fingerprint for the client
 * @note Current implementation is a simple example using user-agent, IP, and timestamp
 *       For production, consider a more robust fingerprinting strategy
 */

const generateFingerprint = (req) => {
  // Extract user-agent and IP from request headers
  const userAgent = req.headers['user-agent'] || 'unknown';
  const ip = req.ip || 'unknown';

  // Combine with timestamp to create a simple unique fingerprint
  return `${userAgent}-${ip}-${Date.now()}`;
};

module.exports = { generateFingerprint };
