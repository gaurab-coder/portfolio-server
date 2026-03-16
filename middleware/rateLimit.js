/**
 * @desc Rate limiting middleware to prevent abuse and excessive requests
 * @usage Apply to routes to limit number of requests per IP within a time window
 * @config windowMs: 15 minutes, max: 1000 requests (adjust to 100 for production)
 * @note Skips rate limiting in non-production environments
 */

const rateLimit = require('express-rate-limit');

const rateLimitMiddleware = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000, // Maximum number of requests per window per IP (adjust to 100 in production)
  skip: () => process.env.NODE_ENV !== 'production', // Skip rate limiting in development
});

module.exports = rateLimitMiddleware;
